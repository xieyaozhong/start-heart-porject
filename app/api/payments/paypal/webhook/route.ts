import { and,eq } from "drizzle-orm";
import { getDb } from "@/db";
import { namingOrders as orders } from "@/db/schema";
import { configuration, change, reconcile, openStates } from "@/lib/paypal";
import { paypalClient } from "@/lib/paypal-api";

type EventData={event_type:string;resource:{
  id:string; supplementary_data?:{related_ids?:{order_id?:string;capture_id?:string}};
  links?:{rel:string;href:string}[]
}};
export async function POST(request:Request){
  const reply=(status:number)=>new Response(null,{status});
  const cfg=configuration();
  if(!cfg)return reply(503);
  if(!request.headers.has("paypal-transmission-sig"))return reply(400);
  try{
    const raw=await request.text();
    if(raw.length>256000)return reply(413);
    const api=await paypalClient(cfg);
    if(!await api.verify(request.headers,raw))return reply(401);
    const {event_type:type,resource:r}=JSON.parse(raw) as EventData;
    const reversal=["PAYMENT.CAPTURE.REFUNDED","PAYMENT.CAPTURE.REVERSED"].includes(type);
    if(!reversal && !["CHECKOUT.ORDER.APPROVED","PAYMENT.CAPTURE.COMPLETED","PAYMENT.CAPTURE.PENDING","PAYMENT.CAPTURE.DENIED","PAYMENT.CAPTURE.DECLINED"].includes(type))return reply(204);
    const ids=r.supplementary_data?.related_ids;
    const remote=type==="CHECKOUT.ORDER.APPROVED"?r.id:ids?.order_id;
    const cap=ids?.capture_id ?? (type==="PAYMENT.CAPTURE.REFUNDED"
      ? r.links?.find(l=>l.rel==="up")?.href.match(/\/captures\/([A-Z0-9]+)$/)?.[1] : r.id);
    if(!remote && !cap)return reply(400);
    const [row]=await getDb().select().from(orders).where(and(eq(orders.paymentProvider,"paypal"),
      remote ? eq(orders.paymentTradeNo,remote) : eq(orders.paymentTradeId,cap!)));
    if(!row || row.simulatedPayment!==(cfg.mode==="sandbox"))return reply(204);
    if(reversal){
      if(row.paymentTradeId && cap && row.paymentTradeId!==cap)return reply(400);
      await change(row,[...openStates,"confirmed"],"payment_review",{paymentMessage:"PayPal refund or reversal. Review in PayPal."});
    }else await reconcile(row,api);
    return reply(204);
  }catch{return reply(503);}
}
