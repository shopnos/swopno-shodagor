"use client";
import { useEffect,useState } from "react";
import Link from "next/link";
import {useRouter} from "next/navigation";
import {useAuth} from "@/components/auth/auth-provider";
import {auth} from "@/lib/firebase/client";
import {IntegrationSettings,type IntegrationFlags} from "@/components/admin/integration-settings";
const defaults:IntegrationFlags={bkashEnabled:false,smsEnabled:false,courierEnabled:false,fraudCheckerEnabled:false};
export default function IntegrationsPage(){
 const router=useRouter();const {user,loading}=useAuth();const [flags,setFlags]=useState(defaults);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 useEffect(()=>{if(!loading&&!user)router.replace("/login");},[loading,user,router]);
 useEffect(()=>{if(loading||!user||user.role!=="super_admin")return; (async()=>{try{const token=await auth!.currentUser!.getIdToken();const r=await fetch("/api/admin/integrations",{headers:{Authorization:"Bearer "+token},cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error);setFlags(d.settings);}catch(e){setError(e instanceof Error?e.message:"সেটিংস লোড হয়নি।");}})();},[loading,user]);
 async function save(value:IntegrationFlags){setError("");setNotice("");const token=await auth!.currentUser!.getIdToken();const r=await fetch("/api/admin/integrations",{method:"PUT",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(value)});const d=await r.json();if(!r.ok)throw new Error(d.error);setFlags(d.settings);setNotice("Integration flags সংরক্ষিত হয়েছে।")}
 if(loading||!user)return <main className="p-8">অ্যাকাউন্ট যাচাই হচ্ছে...</main>;
 if(user.role!=="super_admin")return <main className="p-8">শুধু Super Admin এই সেটিংস পরিবর্তন করতে পারবেন।</main>;
 return <main className="min-h-screen bg-[#f7f5ef] p-4"><div className="mx-auto max-w-3xl"><Link href="/account">← অ্যাকাউন্ট</Link>{error&&<p role="alert" className="mt-4 text-red-700">{error}</p>}{notice&&<p role="status" className="mt-4 text-green-800">{notice}</p>}<IntegrationSettings initialValue={flags} onSave={save}/><p className="text-sm text-amber-800">সতর্কতা: Toggle চালু করলেই পেমেন্ট/SMS/Courier চালু হয় না। সংশ্লিষ্ট provider credentials ও server-side implementation আলাদাভাবে যোগ করতে হবে।</p></div></main>;
}
