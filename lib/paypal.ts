import { env } from "cloudflare:workers";
import { and, eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { namingOrders as orders } from "@/db/schema";
import { paypalClient, paypalConfig, verifyOrder } from "./paypal-api";

export const configuration=()=>paypalConfig(env as unknown as Parameters<typeof paypalConfig>[0]);
export function paypalInfo(){
  const cfg=configuration();
  return {provider:"PayPal",mode:cfg?.mode??"offline",merchantConfigured:Boolean(cfg),currency:"USD"};
}
export const unavailable=()=>Response.json({error:"PayPal checkout is not available right now. No payment was taken."},{status:503});
export type Row=typeof orders.$inferSelect;
export type Client=Awaited<ReturnType<typeof paypalClient>>;
export const openStates=["payment_pending","capturing"];
export async function change(row:Row,from:string[],to:string,fields:Partial<Row>={}){
  const [updated]=await getDb().update(orders).set({...fields,status:to,paymentUpdatedAt:new Date().toISOString()})
    .where(and(eq(orders.id,row.id),eq(orders.paymentProvider,"paypal"),inArray(orders.status,from))).returning();
  return updated;
}

export async function reconcile(row:Row,api:Client) {
  if(!openStates.includes(row.status) || !row.paymentTradeNo || !row.amountUsdCents)return;
  // Claim the approval before capture. Cancel and capture cannot both win.
  const expected={remote:row.paymentTradeNo,local:row.id,cents:row.amountUsdCents};
  if(row.status==="payment_pending"){
    const pre=verifyOrder(await api.read(expected.remote),expected);
    if(pre.state==="waiting")return;
    if(!await change(row,["payment_pending"],"capturing",{paymentMessage:"Checking PayPal confirmation"}))return;
  }
  const result=await api.capture(expected);
  const from=["capturing"];
  if(result.state==="paid"){
    const now=new Date().toISOString();
    await change(row,from,row.simulatedPayment?"test_paid":"confirmed",{
      paymentTradeId:result.capture,paymentMessage:null,
      ...(row.simulatedPayment ? {paypalSlot:null} : {
        paidAt:now,confirmedAt:now,registryCode:"NOR-"+crypto.randomUUID().replaceAll("-","").slice(0,20).toUpperCase()
      })
    });
  }else if(result.state==="pending"){
    await change(row,from,"capturing",{paymentTradeId:result.capture,paymentMessage:"PayPal is processing your payment."});
  }else if(result.state==="failed"){
    await change(row,from,"payment_failed",{paypalSlot:null,paymentMessage:"PayPal did not complete this payment."});
  }else if(result.state==="review"){
    await change(row,from,"payment_review",{paymentMessage:"Contact NOCTUA with your order number. Do not pay again."});
  }
}
