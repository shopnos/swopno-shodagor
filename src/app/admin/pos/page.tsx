"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { getAdminProducts, getAdminProduct, type AdminProductListItem } from "@/lib/catalog/admin-api";
import type { Product } from "@/types/catalog";
import { auth } from "@/lib/firebase/client";
export default function PosPage(){
 const router=useRouter();const {user,loading}=useAuth();
 const [products,setProducts]=useState<AdminProductListItem[]>([]);const [product,setProduct]=useState<Product|null>(null);
 const [productId,setProductId]=useState("");const [quantity,setQuantity]=useState(1);const [colorId,setColorId]=useState("");const [sizeId,setSizeId]=useState("");
 const [payment,setPayment]=useState("cash");const [customer,setCustomer]=useState("");const [phone,setPhone]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");const [error,setError]=useState("");
 const requestId=useRef("");
 useEffect(()=>{if(!loading&&!user)router.replace("/login");},[loading,user,router]);
 useEffect(()=>{if(!loading&&user&&(user.role==="super_admin"||user.role==="manager"))getAdminProducts().then(setProducts).catch(e=>setError(e.message));},[loading,user]);
 useEffect(()=>{if(productId){getAdminProduct(productId).then(p=>{setProduct(p);setColorId("");setSizeId("");}).catch(e=>setError(e.message));}},[productId]);
 const selectedProduct=product?.id===productId?product:null;const color=selectedProduct?.colors?.find(c=>c.id===colorId);const size=color?.sizes.find(s=>s.id===sizeId);
 const unitPrice=selectedProduct?.productType==="simple"?(selectedProduct.salePrice??selectedProduct.price??0):(size?.salePrice??color?.salePrice??size?.price??color?.price??0);
 async function submit(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setError("");setMessage("");try{const u=auth?.currentUser;if(!u)throw new Error("Admin account দিয়ে সাইন ইন করুন।");if(!requestId.current)requestId.current=crypto.randomUUID();const token=await u.getIdToken();const res=await fetch("/api/admin/pos",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({requestId:requestId.current,productId,colorId:colorId||undefined,sizeId:sizeId||undefined,quantity,customerName:customer,phone,paymentMethod:payment})});const data=await res.json();if(!res.ok)throw new Error(data.error??"বিক্রয় হয়নি।");requestId.current="";setMessage("বিক্রয় সম্পন্ন: "+data.sale.orderNumber+" | ৳"+Number(data.sale.total).toLocaleString("bn-BD"));setQuantity(1);setCustomer("");setPhone("");}catch(e){setError(e instanceof Error?e.message:"বিক্রয় সম্পন্ন হয়নি।");}finally{setBusy(false);}}
 if(loading||!user)return <main className="p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
 if(user.role!=="super_admin"&&user.role!=="manager")return <main className="p-8">POS ব্যবহারের অনুমতি নেই।</main>;
 return <main className="min-h-screen bg-[#f7f5ef] p-4 text-[#172c27]"><div className="mx-auto max-w-3xl"><Link href="/account" className="text-sm font-semibold text-[#0b6844]">← অ্যাকাউন্ট</Link><h1 className="mt-4 text-2xl font-bold">POS · সরাসরি বিক্রয়</h1><p className="mt-1 text-sm text-[#617169]">বিক্রয় নিশ্চিত হলে স্টক কমবে এবং বিক্রয়টি সম্পন্ন অর্ডার হিসেবে রিপোর্টে যুক্ত হবে। একই অনুরোধ পুনরায় পাঠালে দ্বিতীয়বার স্টক কমবে না।</p>
 {error&&<p role="alert" className="mt-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}{message&&<p role="status" className="mt-4 rounded bg-green-50 p-3 text-green-800">{message}</p>}
 <form onSubmit={submit} className="mt-5 grid gap-4 rounded-xl bg-white p-5 shadow-sm">
 <label className="grid gap-1 text-sm font-semibold">পণ্য<select required value={productId} onChange={e=>{setProductId(e.target.value);setProduct(null);setColorId("");setSizeId("");}} className="rounded border p-3"><option value="">পণ্য নির্বাচন করুন</option>{products.map(p=><option key={p.id} value={p.id}>{p.name} · {p.productType==="simple"?"Simple":"Variable"}</option>)}</select></label>
 {selectedProduct?.productType==="variable"&&<><label className="grid gap-1 text-sm font-semibold">Color / Design<select required value={colorId} onChange={e=>{setColorId(e.target.value);setSizeId("");}} className="rounded border p-3"><option value="">নির্বাচন করুন</option>{(selectedProduct.colors??[]).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label className="grid gap-1 text-sm font-semibold">Size<select required value={sizeId} onChange={e=>setSizeId(e.target.value)} className="rounded border p-3"><option value="">নির্বাচন করুন</option>{(color?.sizes??[]).map(s=><option key={s.id} value={s.id}>{s.size}</option>)}</select></label></>}
 <label className="grid gap-1 text-sm font-semibold">পরিমাণ<input type="number" min="1" max="1000" required value={quantity} onChange={e=>setQuantity(Number(e.target.value))} className="rounded border p-3"/></label>
 <div className="rounded-lg bg-[#f5f7f3] p-3 text-sm">প্রতি পিস: <strong>৳{Number(unitPrice).toLocaleString("bn-BD")}</strong><br/>মোট: <strong>৳{Number(unitPrice*quantity).toLocaleString("bn-BD")}</strong></div>
 <label className="grid gap-1 text-sm">ক্রেতার নাম (ঐচ্ছিক)<input value={customer} onChange={e=>setCustomer(e.target.value)} className="rounded border p-3"/></label><label className="grid gap-1 text-sm">ফোন (ঐচ্ছিক)<input value={phone} onChange={e=>setPhone(e.target.value)} className="rounded border p-3"/></label>
 <label className="grid gap-1 text-sm">পেমেন্ট পদ্ধতি<select value={payment} onChange={e=>setPayment(e.target.value)} className="rounded border p-3"><option value="cash">নগদ</option><option value="mobile">মোবাইল পেমেন্ট</option></select></label>
 <button disabled={busy||!selectedProduct||(selectedProduct.productType==="variable"&&(!colorId||!sizeId))} className="rounded-lg bg-[#06452f] p-3 font-bold text-white disabled:opacity-50">{busy?"বিক্রয় সংরক্ষণ হচ্ছে...":"বিক্রয় নিশ্চিত করুন"}</button></form></div></main>;
}
