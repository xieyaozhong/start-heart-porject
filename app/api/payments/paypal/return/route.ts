import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { namingOrders as orders } from "@/db/schema";
import { configuration, change, reconcile, openStates } from "@/lib/paypal";
import { paypalClient } from "@/lib/paypal-api";

export async function POST(request:Request){
  const headers={"cache-control":"no-store"};
  if(request.headers.get("origin")!==new URL(request.url).origin || !request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null,{status:403});
  try{
    const {order,remote,action}=await request.json() as Record<string,string>;
    const missing=()=>Response.json({error:"Open the result in the browser used for checkout, or contact NOCTUA with your order number. Do not pay again."},{status:404,headers});
    if(!/^PP-[a-f0-9]{24}$/.test(order))return missing();
    const prefix="__Host-noctua-"+order+"=";
    const key=request.headers.get("cookie")?.split(/;\s*/).find(c=>c.startsWith(prefix))?.slice(prefix.length);
    if(!key)return missing();
    const db=getDb();
    const lookup=()=>db.select().from(orders).where(and(eq(orders.paymentProvider,"paypal"),eq(orders.id,order),eq(orders.paymentToken,key)));
    let [row]=await lookup();
    if(!row || (remote && row.paymentTradeNo!==remote))return missing();
    if(openStates.includes(row.status)){
      if(action==="cancel" && row.status==="payment_pending"){
        await change(row,["payment_pending"],"cancelled",{paypalSlot:null,paymentMessage:null});
      }else{
        const cfg=configuration();
        if(!cfg || (cfg.mode==="sandbox")!==row.simulatedPayment)throw new Error();
        const api=await paypalClient(cfg);
        await reconcile(row,api);
      }
      [row]=await lookup();
    }
    return Response.json({order:{
      id:row.id,desiredName:row.desiredName,packageName:row.packageName,amountUsd:row.amountUsdCents!/100,
      status:row.status==="capturing"?"payment_pending":row.status,registryCode:row.status==="confirmed"?row.registryCode:null,
      paymentMessage:row.paymentMessage,paymentType:row.paymentType,
      gateway:{provider:"PayPal",mode:row.simulatedPayment?"test":"production"}
    }},{headers});
  }catch{
    return Response.json({error:"PayPal verification is delayed. Refresh this page to check again. Do not submit another payment."},{status:503,headers});
  }
}
