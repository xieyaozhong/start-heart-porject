import { test } from "node:test";
import assert from "node:assert/strict";
import { paypalConfig, paypalClient, verifyOrder } from "../lib/paypal-api.ts";
const env={PAYPAL_MODE:"sandbox",PAYPAL_CLIENT_ID:"example",PAYPAL_CLIENT_SECRET:"example",PAYPAL_WEBHOOK_ID:"demo"};
const expected={local:"PP-demo",remote:"ABCDE12345",cents:30000};
const amount={currency_code:"USD",value:"300.00"};
const approval={id:expected.remote,status:"APPROVED",intent:"CAPTURE",purchase_units:[{custom_id:expected.local,invoice_id:expected.local,amount}]};
const complete={...approval,status:"COMPLETED",purchase_units:[{...approval.purchase_units[0],payments:{captures:[{id:"CAPTURE",status:"COMPLETED",amount}]}}]};
test("PayPal fails closed with missing or ambiguous settings",()=>{
  for(const k of Object.keys(env))assert.equal(paypalConfig({...env,[k]:""}),null);
  assert.equal(paypalConfig({...env,PAYPAL_MODE:"test"}),null);
  assert.equal(paypalConfig({...env,PAYPAL_MODE:"live"}).base,"https://api-m.paypal.com");
});
test("only one matching completed USD capture settles the order",()=>{
  assert.equal(verifyOrder(approval,expected).state,"approved");
  assert.equal(verifyOrder(complete,expected).state,"paid");
  for(const change of [
    d=>d.id="OTHER",d=>d.intent="AUTHORIZE",d=>d.purchase_units[0].invoice_id="OTHER",
    d=>d.purchase_units[0].payments.captures.push({}),d=>d.purchase_units[0].amount.currency_code="TWD",
    d=>d.purchase_units[0].payments.captures[0].amount={...amount,value:"1.00"},
    d=>d.purchase_units[0].payments.captures[0].status="REFUNDED"
  ]){const d=structuredClone(complete);change(d);assert.equal(verifyOrder(d,expected).state,"review");}
  const pending=structuredClone(complete);
  pending.purchase_units[0].payments.captures[0].status="PENDING";
  assert.equal(verifyOrder(pending,expected).state,"pending");
});
test("PayPal checkout uses USD, safe approval URLs and stable capture identifiers",async t=>{
  const calls=[];
  let host="www.sandbox.paypal.com";
  let done=false;
  t.mock.method(globalThis,"fetch",async (url,init)=>{
    assert.ok(url.startsWith("https://api-m.sandbox.paypal.com/"));
    calls.push({url,...init});
    if(url.endsWith("/token"))return Response.json({access_token:"mock"});
    if(url.endsWith("/capture"))return Response.json(complete);
    if(url.endsWith(expected.remote))return Response.json(done?complete:approval);
    if(url.endsWith("verify-webhook-signature"))return Response.json({verification_status:"FAILURE"});
    return Response.json({id:expected.remote,links:[{rel:"payer-action",href:"https://"+host+"/checkoutnow?token="+expected.remote}]});
  });
  const api=await paypalClient(paypalConfig(env));
  for(const price of [200,300,500]){
    await api.create(expected.local,price*100,"Test","https://example.com");
    const body=JSON.parse(calls.at(-1).body);
    assert.deepEqual(body.purchase_units[0].amount,{currency_code:"USD",value:price+".00"});
    assert.equal(body.payment_source.paypal.experience_context.user_action,"PAY_NOW");
  }
  host="example.com";
  await assert.rejects(api.create(expected.local,30000,"Test","https://example.com"));
  for(let i=0;i<2;i++){
    assert.equal((await api.capture(expected)).state,"paid");
    assert.equal(calls.at(-1).headers["PayPal-Request-Id"],"capture-PP-demo");
  }
  done=true;
  assert.equal((await api.capture(expected)).state,"paid");
  assert.equal(calls.at(-1).method,"GET");
  assert.equal(await api.verify(new Headers(),"{}"),false);
  const headers=new Headers();
  for(const name of ["transmission-id","transmission-time","auth-algo","cert-url","transmission-sig"])headers.set("paypal-"+name,"demo");
  assert.equal(await api.verify(headers,'{"id":"demo"}'),false);
  assert.equal(JSON.parse(calls.at(-1).body).webhook_id,"demo");
});
