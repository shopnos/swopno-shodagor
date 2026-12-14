import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
import { validateProductCreateInput } from "@/lib/server/product-input";
export const runtime="nodejs"; export const dynamic="force-dynamic";
function parseCsv(text:string){
 const rows:string[][]=[];let row:string[]=[];let cell="";let quoted=false;
 for(let i=0;i<text.length;i++){const c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}else if(c==='"')quoted=true;else if(c===","){row.push(cell);cell="";}else if(c==="\n"){row.push(cell);rows.push(row);row=[];cell="";}else if(c!=="\r")cell+=c;}
 if(quoted)throw new Error("CSV_QUOTE_ERROR");if(cell.length||row.length){row.push(cell);rows.push(row);}return rows;
}
const hashSku=(sku:string)=>createHash("sha256").update(sku).digest("hex");
export async function POST(request:Request){
 try{
  const user=await verifyAdminRequest(request);
  if(user.role!=="super_admin"&&user.role!=="manager")return NextResponse.json({error:"অনুমতি নেই।"},{status:403});
  const body=await request.json().catch(()=>null) as {csv?:unknown}|null;
  if(!body||typeof body.csv!=="string"||body.csv.length>2_000_000)return NextResponse.json({error:"CSV ফাইল সর্বোচ্চ ২ MB হতে পারবে।"},{status:413});
  const rows=parseCsv(body.csv.replace(/^\uFEFF/,""));
  if(rows.length<2||rows.length>101)return NextResponse.json({error:"একবারে ১ থেকে ১০০টি পণ্য Import করা যাবে।"},{status:422});
  const headers=rows[0].map(x=>x.trim());
  if(!["name","productType"].every(k=>headers.includes(k)))return NextResponse.json({error:"CSV header-এ name ও productType থাকতে হবে।"},{status:422});
  const {db}=getAdminServices();let imported=0;const errors:string[]=[];
  for(let i=1;i<rows.length;i++){
   const values=rows[i];if(values.every(v=>!v.trim()))continue;
   const record=Object.fromEntries(headers.map((h,j)=>[h,values[j]??""]));
   let colors:unknown[]=[];
   try{colors=String(record.colors??"").trim()?JSON.parse(String(record.colors)):[];if(!Array.isArray(colors))throw new Error();}catch{errors.push("লাইন "+(i+1)+": colors কলামের JSON সঠিক নয়।");continue;}
   const rawProductType=String(record.productType).trim();
   if(rawProductType!=="simple"&&rawProductType!=="variable"){errors.push("লাইন "+(i+1)+": productType অবশ্যই simple অথবা variable হতে হবে।");continue;}
   const productType=rawProductType;
   const draft={
    name:String(record.name).trim(),categoryName:String(record.categoryName??""),shortDescription:String(record.shortDescription??""),
    description:String(record.description??""),tags:String(record.tags??"").split("|").filter(Boolean),productType,
    ...(productType==="simple"?{sku:String(record.sku??"").trim(),price:Number(record.price),...(String(record.costPrice??"").trim()?{costPrice:Number(record.costPrice)}:{}),...(String(record.salePrice??"").trim()?{salePrice:Number(record.salePrice)}:{}),stockQuantity:Number(record.stockQuantity)}:{}),
    imageUrls:String(record.imageUrls??"").split("|").filter(Boolean),colors:productType==="variable"?colors:[],
    ...(String(record.videoUrl??"").trim()?{videoUrl:String(record.videoUrl)}:{})
   };
   const valid=validateProductCreateInput(draft);
   if(!valid.valid){errors.push("লাইন "+(i+1)+": "+valid.errors.join(" "));continue;}
   const productRef=db.collection("products").doc();const p=valid.value;const now=new Date();
   const slug=(p.name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,60)||"product")+"-"+productRef.id.slice(0,8);
   const colorsDoc=p.productType==="variable"?p.colors.map((color,ci)=>({
    id:color.id,name:color.name.trim(),...(color.swatchImageUrl?{swatchImageUrl:color.swatchImageUrl}:{}),imageUrls:[...color.imageUrls],
    price:color.price,...(color.costPrice!==undefined?{costPrice:color.costPrice}:{}),...(color.salePrice!==undefined?{salePrice:color.salePrice}:{}),stockQuantity:color.stockQuantity,reservedQuantity:0,
    sortOrder:Number.isSafeInteger(color.sortOrder)?color.sortOrder:ci,
    sizes:color.sizes.map((size,si)=>({id:size.id,size:size.size.trim(),sku:`SS-${productRef.id.slice(0,8).toUpperCase()}-C${String(ci+1).padStart(2,"0")}-S${String(si+1).padStart(2,"0")}`,
      ...(size.price!==undefined?{price:size.price}:{}),...(size.costPrice!==undefined?{costPrice:size.costPrice}:{}),...(size.salePrice!==undefined?{salePrice:size.salePrice}:{}),
      ...(size.stockQuantity!==undefined?{stockQuantity:size.stockQuantity,reservedQuantity:0}:{}),isActive:size.isActive!==false}))
   })): [];
   const skus=p.productType==="simple"?[p.sku!]:colorsDoc.flatMap(c=>c.sizes.map(s=>s.sku));
   try{
    await db.runTransaction(async tx=>{
     const refs=skus.map(sku=>({sku,ref:db.collection("skuIndex").doc(hashSku(sku))}));
     const existing=await Promise.all(refs.map(x=>tx.get(x.ref)));
     if(existing.some(x=>x.exists))throw new Error("DUPLICATE_SKU");
     tx.create(productRef,{id:productRef.id,slug,name:p.name,categoryName:p.categoryName,shortDescription:p.shortDescription,description:p.description,tags:p.tags,
      productType:p.productType,status:"draft",featured:false,imageUrls:p.imageUrls,
      ...(p.productType==="simple"?{sku:p.sku,price:p.price,...(p.salePrice!==undefined?{salePrice:p.salePrice}:{}),stockQuantity:p.stockQuantity,reservedQuantity:0}:{colors:colorsDoc}),
      ...(p.videoUrl?{videoUrl:p.videoUrl}:{}),variantCount:skus.length,createdAt:now,updatedAt:now,createdBy:user.uid,updatedBy:user.uid});
     for(const item of refs)tx.create(item.ref,{sku:item.sku,productId:productRef.id,createdAt:now});
     tx.create(db.collection("auditLogs").doc(),{action:"catalog_product_imported",actorUid:user.uid,targetId:productRef.id,targetType:"product",createdAt:now});
    }); imported++;
   }catch{errors.push("লাইন "+(i+1)+": SKU আগে থেকেই ব্যবহৃত হয়েছে বা সংরক্ষণ ব্যর্থ।");}
  }
  return NextResponse.json({success:true,imported,errors});
 }catch(error){const m=error instanceof Error?error.message:"";const status=m==="UNAUTHENTICATED"?401:m==="EMAIL_NOT_VERIFIED"?403:400;return NextResponse.json({error:m==="CSV_QUOTE_ERROR"?"CSV quotation সঠিক নয়।":"CSV Import করা যায়নি।"},{status});}
}
