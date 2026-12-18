import { and, eq, lt, notInArray, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { namingOrders, namingPackages, planets, starSystems } from "@/db/schema";
import { configuration, unavailable } from "@/lib/paypal";
import { paypalClient } from "@/lib/paypal-api";
import { usdFromTwd } from "@/lib/pricing";

export async function POST(request: Request) {
  try {
    const cfg=configuration();
    if(!cfg)return unavailable();
    const origin=new URL(request.url).origin;
    if(request.headers.get("origin")!==origin || !request.headers.get("content-type")?.startsWith("application/json"))
      return new Response(null,{status:403});
    const payload = await request.json() as Record<string, unknown>;
    const packageId = String(payload.packageId ?? "");
    const systemId = String(payload.systemId ?? "");
    const desiredName = String(payload.desiredName ?? "").trim();
    const purchaserName = String(payload.purchaserName ?? "").trim();
    const ownerName = String(payload.ownerName ?? "").trim();
    const email = String(payload.email ?? "").trim().toLowerCase();
    const recipientEmail = String(payload.recipientEmail ?? "").trim().toLowerCase();
    const lifetimeConsent = payload.lifetimeConsent === true;
    const planetId=String(payload.planetId??"");
    const db = getDb();
    const [[plan], [system], [planet]] = await Promise.all([
      db.select().from(namingPackages).where(eq(namingPackages.id, packageId)),
      db.select().from(starSystems).where(eq(starSystems.id, systemId)),
      db.select({id:planets.id}).from(planets).where(and(eq(planets.id,planetId),eq(planets.systemId,systemId))),
    ]);
    if (!plan?.active || system?.status!=="published" || !planet || desiredName.length>40 || ownerName.length>60 || purchaserName.length>60 ||
        ![email,recipientEmail].every(v=>v.length<=160 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) || !desiredName || !purchaserName || !ownerName || !email.includes("@") || !recipientEmail.includes("@") || email === recipientEmail || !lifetimeConsent) {
      return Response.json({ error: "The registry order is incomplete." }, { status: 400 });
    }
    const conflict=()=>Response.json({code:"LIFETIME_LIMIT_REACHED",error:"This email already has a registry or an open payment. Check your original checkout before trying again."},{status:409});
    // An abandoned approval can expire, but never release a payment being captured.
    const slot=cfg.mode+":"+email;
    await db.update(namingOrders).set({status:"cancelled",paypalSlot:null}).where(and(
      eq(namingOrders.paypalSlot,slot),eq(namingOrders.status,"payment_pending"),
      lt(namingOrders.paymentUpdatedAt,new Date(Date.now()-6*3600000).toISOString())));
    const [existing]=await db.select({id:namingOrders.id}).from(namingOrders).where(and(
      sql`lower(${namingOrders.email}) = ${email}`,
      notInArray(namingOrders.status,["payment_failed","test_paid","cancelled"]),
      sql`(${namingOrders.status} = 'confirmed' OR ${namingOrders.paypalSlot} = ${slot} OR
        (${namingOrders.paymentProvider} = 'ecpay' AND ${namingOrders.status} = 'payment_review'))`
    )).limit(1);
    if(existing)return conflict();
    const price=usdFromTwd(plan.priceTwd);
    if(!Number.isSafeInteger(price) || price<=0 || price!==payload.priceUsd)
      return Response.json({error:"Plan price changed. Refresh and review the new price."},{status:409});
    const id="PP-"+crypto.randomUUID().replaceAll("-","").slice(0,24);
    const paymentToken=crypto.randomUUID().replaceAll("-","");
    const publicPackageName = ({ "PKG-EXPLORER": "Explorer", "PKG-OBSERVER": "Observer", "PKG-ARCHIVIST": "Archivist" } as Record<string, string>)[plan.id] ?? (/^[\x00-\x7F]*$/.test(plan.name) ? plan.name : "Celestial Registry");
    const api=await paypalClient(cfg);
    const result=await api.create(id,price*100,publicPackageName,origin);
    // Only release the approval URL after reserving the unique purchaser slot.
    const [row]=await db.insert(namingOrders).values({
      id,systemId,planetId,candidateId:systemId,email,recipientEmail,desiredName,purchaserName,ownerName,
      dedication:String(payload.dedication??"").slice(0,240),packageName:publicPackageName,
      amountTwd:plan.priceTwd,amountUsdCents:price*100,paypalSlot:slot,paymentProvider:"paypal",
      paymentType:"PayPal USD",paymentTradeNo:result.remote,paymentToken,status:"payment_pending",
      simulatedPayment:cfg.mode==="sandbox",paymentUpdatedAt:new Date().toISOString()
    }).onConflictDoNothing().returning({id:namingOrders.id});
    if(!row)return conflict();
    return Response.json({checkoutUrl:result.checkoutUrl,orderId:id},{status:201,headers:{
      "cache-control":"no-store","set-cookie":"__Host-noctua-"+id+"="+paymentToken+"; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age=259200"
    }});
  }catch{return unavailable();}
}
