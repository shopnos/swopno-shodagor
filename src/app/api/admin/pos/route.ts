/* POS sales reserve stock and create an idempotent completed in-person sale. */
import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { reserveInventory } from "@/lib/server/inventory";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
type PosBody = { requestId?: string; productId?: string; colorId?: string; sizeId?: string; quantity?: number; customerName?: string; phone?: string; paymentMethod?: string };
export async function POST(request: Request) {
 try {
  const user=await verifyAdminRequest(request);
  if(user.role!=="super_admin"&&user.role!=="manager")return NextResponse.json({error:"POS ব্যবহারের অনুমতি নেই।"},{status:403});
  const body=await request.json().catch(()=>null) as PosBody|null;
  if(!body||typeof body.requestId!=="string"||!/^[a-f0-9-]{36}$/i.test(body.requestId)||typeof body.productId!=="string"||!body.productId||body.productId.length>128||!Number.isSafeInteger(body.quantity)||!body.quantity||body.quantity<1||body.quantity>1000)
   return NextResponse.json({error:"বিক্রয়ের অনুরোধ, পণ্য ও সঠিক পরিমাণ দিন।"},{status:422});
  const paymentMethod=body.paymentMethod==="mobile"?"mobile":"cash";
  const {db}=getAdminServices(),productRef=db.collection("products").doc(body.productId),orderRef=db.collection("orders").doc(),requestRef=db.collection("posRequests").doc(body.requestId),now=new Date();
  const sale=await db.runTransaction(async tx=>{
   const prior=await tx.get(requestRef);
   if(prior.exists){const saved=prior.data()!;if(saved.createdBy!==user.uid)throw new Error("IDEMPOTENCY_KEY_REUSED");return {...(saved.result as {orderId:string;orderNumber:string;subtotal:number;total:number}),duplicate:true};}
   const snap=await tx.get(productRef);if(!snap.exists)throw new Error("PRODUCT_NOT_FOUND");
   const product=snap.data()!;if(product.status!=="active")throw new Error("PRODUCT_UNAVAILABLE");
   const mutation=reserveInventory(product,{colorId:body.colorId,sizeId:body.sizeId,quantity:body.quantity as number}),subtotal=mutation.unitPrice*(body.quantity as number);
   const orderNumber="POS-"+now.getTime().toString(36).toUpperCase()+"-"+randomUUID().slice(0,5).toUpperCase();
   const result={orderId:orderRef.id,orderNumber,subtotal,total:subtotal};
   tx.update(productRef,{...mutation.productPatch,updatedAt:now});
   tx.create(orderRef,{orderNumber,source:"pos",status:"delivered",paymentMethod,paymentStatus:"paid",customer:{name:typeof body.customerName==="string"?body.customerName.trim().slice(0,100):"Walk-in Customer",phone:typeof body.phone==="string"?body.phone.trim().slice(0,20):""},items:[{productId:body.productId,productName:String(product.name??""),variantName:mutation.variantName,sku:mutation.sku,imageUrl:mutation.imageUrl,unitPrice:mutation.unitPrice,...(mutation.unitCost!==undefined?{unitCost:mutation.unitCost}:{}),quantity:body.quantity,lineTotal:subtotal,inventory:mutation.inventory}],subtotal,deliveryFee:0,total:subtotal,currency:"BDT",createdAt:now,updatedAt:now,createdBy:user.uid});
   tx.create(requestRef,{result,createdAt:now,createdBy:user.uid});
   tx.create(db.collection("auditLogs").doc(),{action:"pos_sale_created",actorUid:user.uid,targetId:orderRef.id,targetType:"order",createdAt:now});
   return {...result,duplicate:false};
  });
  return NextResponse.json({success:true,sale},{status:sale.duplicate?200:201});
 }catch(error){
  const message=error instanceof Error?error.message:"";
  const status=message==="UNAUTHENTICATED"?401:message==="EMAIL_NOT_VERIFIED"?403:message==="IDEMPOTENCY_KEY_REUSED"?409:message==="OUT_OF_STOCK"?409:message==="PRODUCT_NOT_FOUND"?404:message==="PRODUCT_UNAVAILABLE"||message==="VARIANT_UNAVAILABLE"?422:500;
  if(status===500)console.error("POS sale failed:",error);
  return NextResponse.json({error:message==="IDEMPOTENCY_KEY_REUSED"?"এই অনুরোধ নম্বরটি অন্য Admin ব্যবহার করেছেন।":status===409?"পর্যাপ্ত স্টক নেই।":status===404?"পণ্য পাওয়া যায়নি।":status===403?"অনুমতি নেই বা ইমেইল যাচাই হয়নি।":"বিক্রয় সম্পন্ন করা যায়নি।"},{status});
 }
}
