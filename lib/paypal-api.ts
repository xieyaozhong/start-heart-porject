type Runtime = Partial<Record<"PAYPAL_MODE" | "PAYPAL_CLIENT_ID" | "PAYPAL_CLIENT_SECRET" | "PAYPAL_WEBHOOK_ID", string>>;
export function paypalConfig(env: Runtime) {
  const mode = env.PAYPAL_MODE;
  const id = env.PAYPAL_CLIENT_ID?.trim(), secret = env.PAYPAL_CLIENT_SECRET?.trim();
  const webhook = env.PAYPAL_WEBHOOK_ID?.trim();
  if ((mode !== "live" && mode !== "sandbox") || !id || !secret || !webhook) return null;
  return { mode, id, secret, webhook, base: mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com" };
}
type Config = NonNullable<ReturnType<typeof paypalConfig>>;
type Money = {currency_code:string; value:string};
type Capture = {id:string; status:string; amount:Money};
type Order = {
  id:string; status:string; intent:string;
  links?: {rel:string; href:string}[];
  purchase_units?: {custom_id:string; invoice_id:string; amount:Money; payments?:{captures?:Capture[]}}[];
};
export type Expected = {local:string; remote:string; cents:number};

export function verifyOrder(data:Order, expected:Expected) {
  const units=data.purchase_units;
  const unit=units?.[0];
  const matches=(m?:Money)=>m?.currency_code==="USD" && m.value===(expected.cents/100).toFixed(2);
  if(!expected.cents || data.id!==expected.remote || data.intent!=="CAPTURE" || units?.length!==1 ||
     !unit || unit.custom_id!==expected.local || unit.invoice_id!==expected.local || !matches(unit.amount)) {
    return {state:"review"} as const;
  }
  const caps=unit.payments?.captures ?? [];
  if (!caps.length) {
    if (data.status==="APPROVED") return {state:"approved"} as const;
    if (data.status==="VOIDED") return {state:"failed"} as const;
    return {state:"waiting"} as const;
  }
  const cap=caps[0];
  if(caps.length!==1 || !cap.id || !matches(cap.amount)) return {state:"review"} as const;
  if(cap.status==="COMPLETED" && data.status==="COMPLETED") return {state:"paid",capture:cap.id} as const;
  if(["DECLINED","FAILED","DENIED"].includes(cap.status)) return {state:"failed"} as const;
  if(cap.status==="PENDING") return {state:"pending",capture:cap.id} as const;
  return {state:"review"} as const;
}

export async function paypalClient(cfg:Config) {
  const auth=await fetch(cfg.base+"/v1/oauth2/token",{
    method:"POST",redirect:"error",signal:AbortSignal.timeout(9000),
    headers:{Authorization:"Basic "+btoa(cfg.id+":"+cfg.secret),"Content-Type":"application/x-www-form-urlencoded"},
    body:"grant_type=client_credentials"
  });
  if(!auth.ok)throw new Error("PayPal authentication failed");
  const {access_token}=await auth.json() as {access_token:string};
  if(!access_token)throw new Error("Missing access token");
  async function api<T>(path:string,body?:string,key?:string):Promise<T>{
    const res=await fetch(cfg.base+path,{
      method:body?"POST":"GET",body,redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{Authorization:"Bearer "+access_token,"Content-Type":"application/json",Prefer:"return=representation",
        ...(key?{"PayPal-Request-Id":key}:{})}
    });
    if(!res.ok)throw new Error("PayPal request unsuccessful: "+res.status);
    return await res.json() as T;
  }
  const orders="/v2/checkout/orders";
  const path=(id:string)=>orders+"/"+encodeURIComponent(id);
  return {
    async create(local:string,cents:number,plan:string,origin:string) {
      const result=origin+"/payment/result?order="+encodeURIComponent(local);
      const data=await api<Order>(orders,JSON.stringify({
        intent:"CAPTURE",
        purchase_units:[{custom_id:local,invoice_id:local,description:("NOCTUA · "+plan+" · Symbolic registry").slice(0,120),
          amount:{currency_code:"USD",value:(cents/100).toFixed(2)}}],
        payment_source:{paypal:{experience_context:{
          brand_name:"NOCTUA",user_action:"PAY_NOW",shipping_preference:"NO_SHIPPING",
          return_url:result+"&paypal=return",cancel_url:result+"&paypal=cancel"
        }}}
      }),"create-"+local);
      const href=data.links?.find(l=>l.rel==="payer-action" || l.rel==="approve")?.href;
      if(!href || !/^[A-Z0-9]{8,32}$/.test(data.id)) throw new Error("Missing PayPal approval");
      const link=new URL(href);
      const host=cfg.mode==="live"?"www.paypal.com":"www.sandbox.paypal.com";
      if(link.origin!=="https://"+host || link.searchParams.get("token")!==data.id)throw new Error("Unexpected approval link");
      return {remote:data.id,checkoutUrl:link.href};
    },
    read:(id:string)=>api<Order>(path(id)),
    async capture(expected:Expected){
      const state=verifyOrder(await this.read(expected.remote),expected);
      if(state.state!=="approved")return state;
      const data=await api<Order>(path(expected.remote)+"/capture","{}","capture-"+expected.local);
      // Some funding sources omit purchase-unit details in the capture response.
      const result=verifyOrder(data,expected);
      return result.state==="review"?verifyOrder(await this.read(expected.remote),expected):result;
    },
    async verify(headers:Headers,raw:string){
      const fields:Record<string,string>={webhook_id:cfg.webhook};
      for(const name of ["transmission_id","transmission_time","auth_algo","cert_url","transmission_sig"]) {
        const val=headers.get("paypal-"+name.replaceAll("_","-"));
        if(!val)return false;
        fields[name]=val;
      }
      const body=JSON.stringify(fields).slice(0,-1)+',"webhook_event":'+raw+'}';
      const result=await api<{verification_status:string}>("/v1/notifications/verify-webhook-signature",body);
      return result.verification_status==="SUCCESS";
    }
  };
}
