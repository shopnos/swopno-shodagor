import {NextResponse} from "next/server";import type {QueryDocumentSnapshot} from "firebase-admin/firestore";import {getAdminServices,verifyAdminRequest} from "@/lib/server/firebase-admin";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(request:Request){
 try{
  const user=await verifyAdminRequest(request);if(!["super_admin","manager"].includes(String(user.role)))return NextResponse.json({error:"অনুমতি নেই।"},{status:403});
  const {db}=getAdminServices();const now=new Date();const dhakaDate=new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).format(now);const todayStart=new Date(dhakaDate+"T00:00:00+06:00");const monthStart=new Date(dhakaDate.slice(0,7)+"-01T00:00:00+06:00");
  const [todaySnap,monthSnap,pendingSnap,productSnap]=await Promise.all([
   db.collection("orders").where("createdAt",">=",todayStart).orderBy("createdAt","desc").limit(1000).get(),
   db.collection("orders").where("createdAt",">=",monthStart).orderBy("createdAt","desc").limit(3000).get(),
   db.collection("orders").where("status","==","pending").count().get(),
   db.collection("products").orderBy("createdAt","desc").limit(5000).get()
  ]);
  const sum=(docs:QueryDocumentSnapshot[])=>docs.reduce((n,d)=>{const x=d.data();return x.status==="cancelled"?n:n+Number(x.total??0);},0);
  type StockSize={stockQuantity?:number;reservedQuantity?:number};type StockColor={stockQuantity?:number;reservedQuantity?:number;sizes?:StockSize[]};type Product={status?:string;productType?:string;stockQuantity?:number;reservedQuantity?:number;colors?:StockColor[]};
  const products:Product[]=productSnap.docs.map(d=>d.data() as Product);const activeProducts=products.filter(p=>p.status==="active").length;
  const lowStock=products.filter(p=>{if(p.status!=="active")return false;if(p.productType==="simple")return Math.max(0,Number(p.stockQuantity??0)-Number(p.reservedQuantity??0))<=5;const colors:StockColor[]=Array.isArray(p.colors)?p.colors:[];const stock=colors.reduce((n:number,c:StockColor)=>n+(Array.isArray(c.sizes)&&c.sizes.every((size:StockSize)=>size.stockQuantity!==undefined)?c.sizes.reduce((a:number,size:StockSize)=>a+Math.max(0,Number(size.stockQuantity)-Number(size.reservedQuantity??0)),0):Math.max(0,Number(c.stockQuantity??0)-Number(c.reservedQuantity??0))),0);return stock<=5;}).length;
  return NextResponse.json({today:{orders:todaySnap.docs.filter(d=>d.data().status!=="cancelled").length,sales:sum(todaySnap.docs)},month:{orders:monthSnap.docs.filter(d=>d.data().status!=="cancelled").length,sales:sum(monthSnap.docs),truncated:monthSnap.size===3000},pendingOrders:pendingSnap.data().count,activeProducts,lowStockProducts:lowStock,productListTruncated:productSnap.size===5000});
 }catch(e){const m=e instanceof Error?e.message:"";return NextResponse.json({error:"ড্যাশবোর্ডের তথ্য পাওয়া যায়নি।"},{status:m==="UNAUTHENTICATED"?401:m==="EMAIL_NOT_VERIFIED"?403:500});}
}
