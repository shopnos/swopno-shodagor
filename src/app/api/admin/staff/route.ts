import { NextResponse } from "next/server";
import { getAdminServices, verifyAdminRequest } from "@/lib/server/firebase-admin";
export const runtime="nodejs"; export const dynamic="force-dynamic";
const allowedRoles = new Set(["manager","packer","customer"]);
export async function GET(request:Request){
 try{
  const actor=await verifyAdminRequest(request);
  if(actor.role!=="super_admin")return NextResponse.json({error:"শুধু Super Admin কর্মীদের ভূমিকা দেখতে পারবেন।"},{status:403});
  const {auth}=getAdminServices();const result=await auth.listUsers(1000);
  const users=result.users.map(u=>({uid:u.uid,email:u.email??"",displayName:u.displayName??"",emailVerified:u.emailVerified,disabled:u.disabled,role:typeof u.customClaims?.role==="string"?u.customClaims.role:"customer"}));
  return NextResponse.json({users,truncated:Boolean(result.pageToken)});
 }catch(e){const m=e instanceof Error?e.message:"";return NextResponse.json({error:m==="UNAUTHENTICATED"?"সাইন ইন করুন।":m==="EMAIL_NOT_VERIFIED"?"ইমেইল যাচাই করুন।":"কর্মীদের তালিকা পাওয়া যায়নি।"},{status:m==="UNAUTHENTICATED"?401:m==="EMAIL_NOT_VERIFIED"?403:500});}
}
export async function PUT(request:Request){
 try{
  const actor=await verifyAdminRequest(request);
  if(actor.role!=="super_admin")return NextResponse.json({error:"শুধু Super Admin ভূমিকা পরিবর্তন করতে পারবেন।"},{status:403});
  const body=await request.json().catch(()=>null) as {email?:unknown;role?:unknown}|null;
  const email=typeof body?.email==="string"?body.email.trim().toLowerCase():"";
  const role=typeof body?.role==="string"?body.role:"";
  if(!email||email.length>254||!/^\S+@\S+\.\S+$/.test(email)||!allowedRoles.has(role))return NextResponse.json({error:"সঠিক ইমেইল ও অনুমোদিত ভূমিকা নির্বাচন করুন।"},{status:422});
  const {auth,db}=getAdminServices();const target=await auth.getUserByEmail(email);
  if(target.uid===actor.uid)return NextResponse.json({error:"নিজের Super Admin ভূমিকা এই পেজ থেকে পরিবর্তন করা যাবে না।"},{status:409});
  if(target.customClaims?.role==="super_admin")return NextResponse.json({error:"অন্য Super Admin-এর ভূমিকা এখানে পরিবর্তন করা যাবে না।"},{status:409});
  await auth.setCustomUserClaims(target.uid,{...(target.customClaims??{}),role});
  await auth.revokeRefreshTokens(target.uid);
  await db.collection("auditLogs").add({action:"staff_role_updated",actorUid:actor.uid,targetId:target.uid,targetType:"user",role,createdAt:new Date()});
  return NextResponse.json({success:true,message:"ভূমিকা আপডেট হয়েছে। কর্মীকে আবার লগইন করতে হবে।"});
 }catch(e){const m=e instanceof Error?e.message:"";const status=m==="UNAUTHENTICATED"?401:m==="EMAIL_NOT_VERIFIED"?403:m==="auth/user-not-found"?404:500;return NextResponse.json({error:status===404?"এই ইমেইলে কোনো অ্যাকাউন্ট পাওয়া যায়নি।":status===401?"সাইন ইন করুন।":status===403?"ইমেইল যাচাই করুন।":"ভূমিকা পরিবর্তন করা যায়নি।"},{status});}
}
