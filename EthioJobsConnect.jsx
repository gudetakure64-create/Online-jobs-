/*
  EthioJobs Connect — Full Supabase Integration
  ──────────────────────────────────────────────
  Setup:
  1. Run schema.sql in Supabase SQL Editor first
  2. npm install @supabase/supabase-js
  3. Create .env:
       VITE_SUPABASE_URL=https://ufwmgsnoxcqwlwbwzfzq.supabase.co
       VITE_SUPABASE_ANON_KEY=your_rotated_anon_key
  4. Supabase Dashboard → Authentication → Providers → enable Google
*/

import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const C = {
  green:"#078930", greenDark:"#056020", greenLight:"#E8F5ED",
  yellow:"#FCDD09", red:"#DA121A",
  navy:"#0A1628", navyLight:"#112240", navyMid:"#1A3A5C",
  gray:"#8892A4", grayLight:"#E8EDF5", dark:"#0D1B2A",
  cbe:"#003087", telebirr:"#0099D6", purple:"#7C3AED",
};

const PAYMENT_CONFIG = {
  cbe:      { account:"1000442861009", name:"EthioJobs Connect PLC", bank:"Commercial Bank of Ethiopia" },
  telebirr: { number:"0917679292",     name:"EthioJobs Connect",     provider:"Telebirr (Ethio Telecom)" },
};

const PLANS = [
  { id:"seeker_pro",         role:"seeker",   name:"Job Seeker Pro", price:299,  badge:null,         color:C.green,
    features:["Unlimited applications","AI CV Review & ATS Score","Cover Letter Generator","Interview Practice","Priority visibility","Application tracking","Email & SMS alerts"] },
  { id:"employer_basic",     role:"employer", name:"Employer Basic",  price:1499, badge:"POPULAR",    color:C.navy,
    features:["Post up to 5 jobs/month","View all applicants","Applicant filtering","Basic analytics","Email support","Company profile page"] },
  { id:"employer_pro",       role:"employer", name:"Employer Pro",    price:3499, badge:"BEST VALUE", color:C.green,
    features:["Unlimited job postings","Featured placement","Advanced AI matching","Full analytics","Priority support","Verified badge","Bulk export","Interview scheduler"] },
  { id:"employer_enterprise",role:"employer", name:"Enterprise",      price:9999, badge:"ENTERPRISE", color:C.purple,
    features:["Everything in Pro","Dedicated account manager","Custom branding","API access","Bulk posting tools","SLA guarantee","Quarterly reports","Custom integrations"] },
];

const CATEGORIES = [
  {name:"Technology",count:342,icon:"💻"},{name:"Finance",count:218,icon:"💰"},
  {name:"Marketing",count:195,icon:"📣"},{name:"Engineering",count:287,icon:"⚙️"},
  {name:"Healthcare",count:156,icon:"🏥"},{name:"Education",count:203,icon:"📚"},
  {name:"Design",count:89,icon:"🎨"},{name:"HR",count:112,icon:"👥"},
];
const STATS_STATIC = [
  {label:"Active Jobs",value:"12,847",trend:"+18%"},{label:"Companies",value:"2,340",trend:"+24%"},
  {label:"Job Seekers",value:"380K+",trend:"+31%"},{label:"Placements",value:"94,000",trend:"+15%"},
];
const NAV_ITEMS = [
  {id:"dashboard",icon:"⊞",label:"Dashboard"},
  {id:"jobs",icon:"🔍",label:"Find Jobs"},
  {id:"applications",icon:"📋",label:"Applications"},
  {id:"ai",icon:"✦",label:"AI Tools"},
  {id:"cv",icon:"📄",label:"CV Builder"},
  {id:"saved",icon:"♡",label:"Saved Jobs"},
  {id:"pricing",icon:"💳",label:"Pricing"},
  {id:"payments",icon:"🧾",label:"My Payments"},
  {id:"profile",icon:"◉",label:"My Profile"},
];
const STATUS_COLORS = {
  Interview:{bg:"#E8F5E9",text:"#078930"},Shortlisted:{bg:"#E3F2FD",text:"#1565C0"},
  Pending:{bg:"#FFF8E1",text:"#F57F17"},Viewed:{bg:"#F3E5F5",text:"#6A1B9A"},
  Rejected:{bg:"#FFEBEE",text:"#DA121A"},Accepted:{bg:"#E8F5E9",text:"#1B5E20"},
};
const AI_TOOLS = [
  {icon:"📄",title:"CV Review",     desc:"AI feedback on your resume with ATS score",        color:C.green},
  {icon:"✉️",title:"Cover Letter", desc:"Generate tailored cover letters in seconds",         color:C.navyMid},
  {icon:"🎯",title:"Job Match",    desc:"AI finds jobs that fit your skills and goals",       color:C.red},
  {icon:"🎤",title:"Interview Prep",desc:"Practice with role-specific AI interview questions",color:"#F57F17"},
  {icon:"📈",title:"Career Path",  desc:"Discover your next career move with AI guidance",    color:C.green},
  {icon:"🔧",title:"Skill Gap",    desc:"See which skills to learn for your dream job",       color:C.navyMid},
];
const CV_TEMPLATES = [
  {id:"modern",name:"Modern",accent:C.green},
  {id:"classic",name:"Classic",accent:C.navy},
  {id:"minimal",name:"Minimal",accent:"#1a1a1a"},
  {id:"creative",name:"Creative",accent:C.purple},
];
const DEFAULT_CV = {
  name:"",title:"",email:"",phone:"",location:"Addis Ababa, Ethiopia",summary:"",
  experience:[{company:"",role:"",period:"",bullets:[""]}],
  education:[{school:"",degree:"",year:""}],
  skills:[],languages:["Amharic (Native)"],
};

function genTxRef() {
  return "ETJ-"+Date.now().toString(36).toUpperCase()+"-"+Math.random().toString(36).substr(2,4).toUpperCase();
}
function fmtDate(ts) {
  return new Date(ts).toLocaleDateString("en-ET",{day:"2-digit",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit"});
}
function timeAgo(ts) {
  const d=Date.now()-new Date(ts).getTime(), m=Math.floor(d/60000);
  if(m<1) return "Just now"; if(m<60) return m+"m ago";
  const h=Math.floor(m/60); if(h<24) return h+"h ago";
  return Math.floor(h/24)+"d ago";
}

async function callAI(messages,system) {
  // PRODUCTION: replace with → fetch("/api/ai/chat",{method:"POST",body:JSON.stringify({messages,system})})
  const res=await fetch("https://api.anthropic.com/v1/messages",{
    method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({model:"claude-sonnet-4-6",max_tokens:1000,system,messages}),
  });
  if(!res.ok) throw new Error("AI error "+res.status);
  const d=await res.json();
  return d.content?.map(c=>c.text||"").join("")||"";
}

function useSupabase() {
  const [user,setUser]=useState(null);
  const [profile,setProfile]=useState(null);
  const [loading,setLoading]=useState(true);

  const fetchProfile=async(uid)=>{
    const{data}=await supabase.from("profiles").select("*").eq("id",uid).single();
    setProfile(data); setLoading(false);
  };

  useEffect(()=>{
    supabase.auth.getSession().then(({data:{session}})=>{
      setUser(session?.user??null);
      if(session?.user) fetchProfile(session.user.id); else setLoading(false);
    });
    const{data:l}=supabase.auth.onAuthStateChange((_,session)=>{
      setUser(session?.user??null);
      if(session?.user) fetchProfile(session.user.id); else{setProfile(null);setLoading(false);}
    });
    return()=>l.subscription.unsubscribe();
  },[]);

  const signUp=async(email,password,fullName)=>{
    const{error}=await supabase.auth.signUp({email,password,options:{data:{full_name:fullName}}});
    return error;
  };
  const signIn=async(email,password)=>{
    const{error}=await supabase.auth.signInWithPassword({email,password}); return error;
  };
  const signInGoogle=async()=>{
    await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin}});
  };
  const resetPassword=async(email)=>{
    const{error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/reset-password"});
    return error;
  };
  const signOut=async()=>await supabase.auth.signOut();
  const updateProfile=async(updates)=>{
    const{error}=await supabase.from("profiles").update({...updates,updated_at:new Date()}).eq("id",user.id);
    if(!error) setProfile(p=>({...p,...updates})); return error;
  };

  return{user,profile,loading,signUp,signIn,signInGoogle,resetPassword,signOut,updateProfile,refetchProfile:()=>user&&fetchProfile(user.id)};
}

function AnimatedNumber({target}){
  const[val,setVal]=useState(0);
  useEffect(()=>{
    const num=parseInt(target.replace(/[^0-9]/g,""));
    let s=0;const step=Math.ceil(num/40);
    const t=setInterval(()=>{s+=step;if(s>=num){setVal(num);clearInterval(t);}else setVal(s);},30);
    return()=>clearInterval(t);
  },[target]);
  return<span>{target.includes("K")?(val/1000).toFixed(0)+"K+":val.toLocaleString()}</span>;
}

function Spinner({size=20,color=C.green}){
  return<div style={{width:size,height:size,border:`3px solid ${color}30`,borderTopColor:color,borderRadius:"50%",animation:"spin 0.8s linear infinite",flexShrink:0}}/>;
}

function JobCard({job,saved,onSave,onApply}){
  return(
    <div style={{background:"#fff",borderRadius:16,padding:20,border:"1.5px solid #E8EDF5",transition:"all 0.2s",cursor:"pointer",position:"relative",overflow:"hidden"}}
      onMouseEnter={e=>{e.currentTarget.style.borderColor=C.green;e.currentTarget.style.boxShadow="0 4px 24px rgba(7,137,48,0.12)";}}
      onMouseLeave={e=>{e.currentTarget.style.borderColor="#E8EDF5";e.currentTarget.style.boxShadow="none";}}>
      {job.featured&&<div style={{position:"absolute",top:0,right:0,background:C.yellow,color:C.navy,fontSize:10,fontWeight:800,padding:"3px 10px",borderBottomLeftRadius:8,letterSpacing:1}}>FEATURED</div>}
      <div style={{display:"flex",gap:14,alignItems:"flex-start"}}>
        <div style={{width:48,height:48,borderRadius:12,background:job.color||C.green,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:800,fontSize:14,flexShrink:0}}>{job.logo||job.company?.slice(0,2).toUpperCase()}</div>
        <div style={{flex:1,minWidth:0}}>
          <div style={{fontWeight:700,fontSize:15,color:C.navy,marginBottom:2,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{job.title}</div>
          <div style={{color:C.gray,fontSize:13,marginBottom:8}}>{job.company}</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:6}}>
            <span style={{background:"#F0FFF4",color:C.green,borderRadius:20,padding:"2px 10px",fontSize:12,fontWeight:600}}>📍 {job.location}</span>
            <span style={{background:"#F0F4FF",color:"#3B5BDB",borderRadius:20,padding:"2px 10px",fontSize:12,fontWeight:600}}>⏱ {job.type}</span>
            {job.remote&&<span style={{background:"#FFF0F6",color:"#C2255C",borderRadius:20,padding:"2px 10px",fontSize:12,fontWeight:600}}>🌐 Remote</span>}
          </div>
        </div>
        <button onClick={e=>{e.stopPropagation();onSave(job.id);}} style={{background:"none",border:"none",cursor:"pointer",fontSize:20,color:saved?C.red:"#E8EDF5",transition:"color 0.2s"}}>{saved?"♥":"♡"}</button>
      </div>
      <div style={{marginTop:14,paddingTop:14,borderTop:"1px solid #F0F4FF",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
        <span style={{color:C.green,fontWeight:700,fontSize:14}}>{job.salary}</span>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <span style={{color:C.gray,fontSize:12}}>👥 {job.applicants}</span>
          <span style={{color:C.gray,fontSize:12}}>🕐 {job.created_at?timeAgo(job.created_at):"Recent"}</span>
          {onApply&&<button onClick={e=>{e.stopPropagation();onApply(job);}} style={{background:C.green,color:"#fff",border:"none",borderRadius:8,padding:"5px 14px",cursor:"pointer",fontSize:12,fontWeight:700}}>Apply</button>}
        </div>
      </div>
    </div>
  );
}

function AuthModal({mode:init,onClose,auth}){
  const[mode,setMode]=useState(init||"login");
  const[form,setForm]=useState({name:"",email:"",password:"",confirm:""});
  const[loading,setLoading]=useState(false);
  const[error,setError]=useState("");
  const[success,setSuccess]=useState("");
  const set=k=>e=>setForm(f=>({...f,[k]:e.target.value}));

  const submit=async()=>{
    setError("");setSuccess("");
    if(mode==="register"){
      if(!form.name.trim()) return setError("Full name is required.");
      if(!form.email.includes("@")) return setError("Enter a valid email.");
      if(form.password.length<8) return setError("Password must be at least 8 characters.");
      if(form.password!==form.confirm) return setError("Passwords do not match.");
      setLoading(true);
      const err=await auth.signUp(form.email,form.password,form.name);
      setLoading(false);
      if(err) return setError(err.message);
      return setSuccess("Account created! Check your email to verify, then sign in.");
    }
    if(mode==="forgot"){
      if(!form.email.includes("@")) return setError("Enter your registered email.");
      setLoading(true);
      const err=await auth.resetPassword(form.email);
      setLoading(false);
      if(err) return setError(err.message);
      return setSuccess("Reset link sent! Check your inbox.");
    }
    setLoading(true);
    const err=await auth.signIn(form.email,form.password);
    setLoading(false);
    if(err) return setError(err.message);
    onClose();
  };

  const inp={width:"100%",padding:"11px 14px",borderRadius:10,border:"1.5px solid #E8EDF5",fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit"};
  const lbl={fontSize:13,fontWeight:600,color:C.navy,marginBottom:5,display:"block"};

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(10,22,40,0.75)",zIndex:3000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#fff",borderRadius:20,width:"100%",maxWidth:420,boxShadow:"0 24px 80px rgba(0,0,0,0.25)",overflow:"hidden"}}>
        <div style={{background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,padding:"22px 24px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{color:C.yellow,fontSize:10,fontWeight:800,letterSpacing:2,marginBottom:4}}>ETHIOJOBS CONNECT</div>
            <div style={{color:"#fff",fontWeight:800,fontSize:18}}>{mode==="login"?"Welcome back":mode==="register"?"Create your account":"Reset password"}</div>
          </div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16}}>✕</button>
        </div>
        <div style={{padding:24}}>
          {mode!=="forgot"&&(
            <>
              <button onClick={auth.signInGoogle} style={{width:"100%",padding:"11px",border:"1.5px solid #E8EDF5",borderRadius:10,background:"#fff",display:"flex",alignItems:"center",justifyContent:"center",gap:10,cursor:"pointer",fontSize:14,fontWeight:600,color:C.navy,marginBottom:16}}>
                <span style={{fontWeight:900,fontSize:16,color:"#4285F4"}}>G</span> Continue with Google
              </button>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:16}}>
                <div style={{flex:1,height:1,background:"#E8EDF5"}}/><span style={{fontSize:12,color:C.gray}}>or</span><div style={{flex:1,height:1,background:"#E8EDF5"}}/>
              </div>
            </>
          )}
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {mode==="register"&&<div><label style={lbl}>Full Name</label><input style={inp} placeholder="Abebe Birru" value={form.name} onChange={set("name")}/></div>}
            <div><label style={lbl}>Email</label><input style={inp} type="email" placeholder="you@example.com" value={form.email} onChange={set("email")}/></div>
            {mode!=="forgot"&&<div><label style={lbl}>Password</label><input style={inp} type="password" placeholder={mode==="register"?"Min. 8 characters":"••••••••"} value={form.password} onChange={set("password")}/></div>}
            {mode==="register"&&<div><label style={lbl}>Confirm password</label><input style={inp} type="password" placeholder="Re-enter password" value={form.confirm} onChange={set("confirm")}/></div>}
          </div>
          {mode==="login"&&<div style={{textAlign:"right",marginTop:8}}><button onClick={()=>{setMode("forgot");setError("");setSuccess("");}} style={{background:"none",border:"none",color:C.green,fontSize:13,cursor:"pointer",fontWeight:600}}>Forgot password?</button></div>}
          {error&&<div style={{background:"#FEF2F2",color:"#991B1B",borderRadius:8,padding:"10px 14px",fontSize:13,marginTop:12}}>⚠ {error}</div>}
          {success&&<div style={{background:"#F0FDF4",color:"#166534",borderRadius:8,padding:"10px 14px",fontSize:13,marginTop:12}}>✓ {success}</div>}
          <button onClick={submit} disabled={loading} style={{width:"100%",background:loading?"#ccc":`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:12,padding:"13px",cursor:loading?"wait":"pointer",fontWeight:800,fontSize:15,marginTop:18,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
            {loading&&<Spinner size={16} color="#fff"/>}
            {loading?"Please wait…":mode==="login"?"Sign in":mode==="register"?"Create account":"Send reset link"}
          </button>
          <div style={{textAlign:"center",marginTop:16,fontSize:13,color:C.gray}}>
            {mode==="login"&&<><span>No account? </span><button onClick={()=>{setMode("register");setError("");}} style={{background:"none",border:"none",color:C.green,fontWeight:700,cursor:"pointer"}}>Sign up free</button></>}
            {mode==="register"&&<><span>Have an account? </span><button onClick={()=>{setMode("login");setError("");}} style={{background:"none",border:"none",color:C.green,fontWeight:700,cursor:"pointer"}}>Sign in</button></>}
            {mode==="forgot"&&<button onClick={()=>{setMode("login");setError("");setSuccess("");}} style={{background:"none",border:"none",color:C.green,fontWeight:700,cursor:"pointer"}}>← Back to sign in</button>}
          </div>
        </div>
      </div>
    </div>
  );
}

function AIChat({onClose,profile}){
  const[messages,setMessages]=useState([{role:"assistant",text:"ሰላም! I'm your AI Career Assistant. How can I help you today?"}]);
  const[input,setInput]=useState("");
  const[loading,setLoading]=useState(false);
  const bottomRef=useRef(null);
  useEffect(()=>{bottomRef.current?.scrollIntoView({behavior:"smooth"});},[messages]);

  const send=async()=>{
    if(!input.trim()||loading) return;
    const userMsg=input.trim();setInput("");
    setMessages(m=>[...m,{role:"user",text:userMsg}]);setLoading(true);
    try{
      const reply=await callAI(
        messages.map(m=>({role:m.role,content:m.text})).concat({role:"user",content:userMsg}),
        `You are an expert Ethiopian career advisor for EthioJobs Connect. The user is ${profile?.full_name||"a job seeker"} working as ${profile?.title||"a professional"} in Ethiopia. Help with CV reviews, cover letters, interview prep, and career advice specific to the Ethiopian job market. Keep responses concise and actionable. Use occasional Amharic phrases naturally.`
      );
      setMessages(m=>[...m,{role:"assistant",text:reply}]);
    }catch{setMessages(m=>[...m,{role:"assistant",text:"Connection error. Please try again."}]);}
    setLoading(false);
  };

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(10,22,40,0.7)",zIndex:1000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#fff",borderRadius:20,width:"100%",maxWidth:520,height:580,display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:"0 24px 80px rgba(0,0,0,0.3)"}}>
        <div style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,padding:"18px 20px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div><div style={{color:"#fff",fontWeight:800,fontSize:16}}>✦ AI Career Assistant</div><div style={{color:"rgba(255,255,255,0.7)",fontSize:12}}>Powered by Claude · EthioJobs Connect</div></div>
          <button onClick={onClose} style={{background:"rgba(255,255,255,0.2)",border:"none",color:"#fff",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16}}>✕</button>
        </div>
        <div style={{flex:1,overflowY:"auto",padding:16,display:"flex",flexDirection:"column",gap:12}}>
          {messages.map((m,i)=>(
            <div key={i} style={{display:"flex",justifyContent:m.role==="user"?"flex-end":"flex-start"}}>
              <div style={{maxWidth:"80%",background:m.role==="user"?C.green:"#F4F6FA",color:m.role==="user"?"#fff":C.navy,padding:"10px 14px",borderRadius:m.role==="user"?"16px 16px 4px 16px":"16px 16px 16px 4px",fontSize:14,lineHeight:1.6,whiteSpace:"pre-wrap"}}>{m.text}</div>
            </div>
          ))}
          {loading&&<div style={{display:"flex",gap:4,padding:"8px 14px",background:"#F4F6FA",borderRadius:"16px 16px 16px 4px",width:"fit-content"}}>{[0,1,2].map(i=><div key={i} style={{width:8,height:8,borderRadius:"50%",background:C.green,animation:`bounce 0.8s ease-in-out ${i*0.15}s infinite`}}/>)}</div>}
          <div ref={bottomRef}/>
        </div>
        <div style={{padding:"12px 16px",borderTop:"1px solid #E8EDF5",display:"flex",gap:8}}>
          <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Ask about CV tips, interview prep…" style={{flex:1,padding:"10px 14px",borderRadius:10,border:"1.5px solid #E8EDF5",fontSize:14,outline:"none",color:C.navy,fontFamily:"inherit"}}/>
          <button onClick={send} disabled={loading} style={{background:C.green,color:"#fff",border:"none",borderRadius:10,padding:"10px 18px",cursor:"pointer",fontWeight:700}}>Send</button>
        </div>
      </div>
    </div>
  );
}

function IR({label,value,action,highlight}){
  return(
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",paddingBottom:8,borderBottom:"1px solid #F0F4FF",marginBottom:2}}>
      <span style={{fontSize:12,color:C.gray}}>{label}</span>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <span style={{fontSize:13,fontWeight:700,color:highlight?C.green:C.navy}}>{value}</span>
        {action}
      </div>
    </div>
  );
}

function PaymentModal({plan,user,onClose,onSuccess}){
  const[step,setStep]=useState("method");
  const[method,setMethod]=useState(null);
  const[senderName,setSenderName]=useState("");
  const[senderRef,setSenderRef]=useState("");
  const[txRef]=useState(genTxRef);
  const[receipt,setReceipt]=useState(null);
  const[copied,setCopied]=useState("");
  const[saveError,setSaveError]=useState("");

  const copy=(text,key)=>{navigator.clipboard?.writeText(text).catch(()=>{});setCopied(key);setTimeout(()=>setCopied(""),2000);};
  const copyBtn=(text,key)=>(
    <button onClick={()=>copy(text,key)} style={{background:copied===key?"#F0FDF4":"#F4F6FA",border:"none",borderRadius:6,padding:"4px 10px",fontSize:11,cursor:"pointer",color:copied===key?C.green:C.gray,fontWeight:700}}>
      {copied===key?"✓ Copied":"Copy"}
    </button>
  );

  const handleConfirm=async()=>{
    if(!senderName.trim()||!senderRef.trim()) return;
    setStep("processing");setSaveError("");
    try{
      const{data,error}=await supabase.from("transactions").insert({
        user_id:user.id,tx_ref:txRef,plan_id:plan.id,plan_name:plan.name,
        amount:plan.price,method,sender_name:senderName,sender_ref:senderRef,
        status:"Pending Verification",
      }).select().single();
      if(error) throw error;
      setReceipt(data);setStep("receipt");onSuccess(data);
    }catch(e){setSaveError("Failed to save: "+e.message);setStep("confirm");}
  };

  return(
    <div style={{position:"fixed",inset:0,background:"rgba(10,22,40,0.75)",zIndex:2000,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
      <div style={{background:"#fff",borderRadius:20,width:"100%",maxWidth:460,maxHeight:"90vh",overflowY:"auto",boxShadow:"0 24px 80px rgba(0,0,0,0.3)"}}>
        <div style={{background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,padding:"18px 20px",display:"flex",justifyContent:"space-between",alignItems:"center",position:"sticky",top:0,zIndex:1}}>
          <div><div style={{color:"rgba(255,255,255,0.6)",fontSize:11,marginBottom:2}}>SUBSCRIBE TO</div><div style={{color:"#fff",fontWeight:800,fontSize:16}}>{plan.name}</div></div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <div style={{color:C.yellow,fontWeight:900,fontSize:18}}>ETB {plan.price.toLocaleString()}<span style={{fontSize:12,color:"rgba(255,255,255,0.5)",fontWeight:400}}>/mo</span></div>
            <button onClick={onClose} style={{background:"rgba(255,255,255,0.15)",border:"none",color:"#fff",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16}}>✕</button>
          </div>
        </div>
        <div style={{padding:"20px 24px",display:"flex",flexDirection:"column",gap:16}}>

          {step==="method"&&(
            <>
              <div style={{fontWeight:700,fontSize:15}}>Choose payment method</div>
              {[{key:"cbe",label:"CBE Bank Transfer",sub:"Commercial Bank of Ethiopia",icon:"🏦",accent:C.cbe},{key:"telebirr",label:"Telebirr",sub:"Ethio Telecom mobile money",icon:"📱",accent:C.telebirr}].map(opt=>(
                <div key={opt.key} onClick={()=>{setMethod(opt.key);setStep("details");}} style={{border:`2px solid ${method===opt.key?opt.accent:"#E8EDF5"}`,borderRadius:14,padding:"16px 18px",cursor:"pointer",display:"flex",alignItems:"center",gap:14,transition:"all 0.2s"}} onMouseEnter={e=>e.currentTarget.style.borderColor=opt.accent} onMouseLeave={e=>e.currentTarget.style.borderColor=method===opt.key?opt.accent:"#E8EDF5"}>
                  <div style={{width:44,height:44,borderRadius:10,background:opt.accent,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20}}>{opt.icon}</div>
                  <div><div style={{fontWeight:700,fontSize:14}}>{opt.label}</div><div style={{fontSize:12,color:C.gray}}>{opt.sub}</div></div>
                  <div style={{marginLeft:"auto",fontSize:18,color:C.grayLight}}>›</div>
                </div>
              ))}
            </>
          )}

          {step==="details"&&method&&(
            <>
              <div style={{display:"flex",alignItems:"center",gap:8}}>
                <button onClick={()=>setStep("method")} style={{background:"none",border:"1px solid #E8EDF5",borderRadius:8,padding:"4px 10px",cursor:"pointer",fontSize:12,color:C.gray}}>← Back</button>
                <div style={{fontWeight:700,fontSize:15}}>Transfer payment</div>
              </div>
              <div style={{background:"#F8FAFF",borderRadius:12,padding:16,border:"1px solid #E8EDF5"}}>
                <div style={{fontSize:12,fontWeight:700,color:C.gray,marginBottom:10,textTransform:"uppercase"}}>{method==="cbe"?"Send to this CBE account":"Send to this Telebirr number"}</div>
                {method==="cbe"?<><IR label="Bank" value={PAYMENT_CONFIG.cbe.bank}/><IR label="Account No." value={PAYMENT_CONFIG.cbe.account} action={copyBtn(PAYMENT_CONFIG.cbe.account,"acct")}/><IR label="Account Name" value={PAYMENT_CONFIG.cbe.name}/></>:<><IR label="Provider" value={PAYMENT_CONFIG.telebirr.provider}/><IR label="Number" value={PAYMENT_CONFIG.telebirr.number} action={copyBtn(PAYMENT_CONFIG.telebirr.number,"num")}/><IR label="Name" value={PAYMENT_CONFIG.telebirr.name}/></>}
                <IR label="Amount" value={`ETB ${plan.price.toLocaleString()}`} highlight/>
                <IR label="Your Ref" value={txRef} action={copyBtn(txRef,"ref")}/>
              </div>
              <div style={{background:"#FEF9E7",borderRadius:10,padding:"10px 14px",fontSize:12,color:"#92400E",border:"1px solid #FDE68A"}}>⚠ Include reference <strong>{txRef}</strong> in your transfer note.</div>
              <div style={{display:"flex",flexDirection:"column",gap:10}}>
                <div><label style={{fontSize:13,fontWeight:600,color:C.navy,marginBottom:5,display:"block"}}>Your full name (as on the transfer)</label><input value={senderName} onChange={e=>setSenderName(e.target.value)} placeholder="e.g. Abebe Birru" style={{width:"100%",padding:"10px 14px",borderRadius:10,border:"1.5px solid #E8EDF5",fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
                <div><label style={{fontSize:13,fontWeight:600,color:C.navy,marginBottom:5,display:"block"}}>{method==="cbe"?"CBE transaction number":"Telebirr transaction ID"}</label><input value={senderRef} onChange={e=>setSenderRef(e.target.value)} placeholder={method==="cbe"?"e.g. FT24062300001234":"e.g. TB20240623XXXX"} style={{width:"100%",padding:"10px 14px",borderRadius:10,border:"1.5px solid #E8EDF5",fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/></div>
              </div>
              <button onClick={()=>{if(senderName.trim()&&senderRef.trim())setStep("confirm");}} style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:12,padding:"13px",cursor:"pointer",fontWeight:800,fontSize:15}}>Review & confirm →</button>
            </>
          )}

          {step==="confirm"&&(
            <>
              <div style={{fontWeight:700,fontSize:15}}>Review your submission</div>
              <div style={{background:"#F8FAFF",borderRadius:12,padding:16,border:"1px solid #E8EDF5",display:"flex",flexDirection:"column",gap:8}}>
                {[["Plan",plan.name],["Amount","ETB "+plan.price.toLocaleString()],["Method",method==="cbe"?"CBE Bank Transfer":"Telebirr"],["Your Name",senderName],[method==="cbe"?"CBE Txn No.":"Telebirr Txn ID",senderRef],["Our Ref",txRef]].map(([k,v])=>(
                  <div key={k} style={{display:"flex",justifyContent:"space-between",paddingBottom:8,borderBottom:"1px solid #F3F4F6"}}>
                    <span style={{fontSize:13,color:C.gray}}>{k}</span>
                    <span style={{fontSize:13,fontWeight:700,color:C.navy,maxWidth:220,textAlign:"right"}}>{v}</span>
                  </div>
                ))}
              </div>
              {saveError&&<div style={{background:"#FEF2F2",color:"#991B1B",borderRadius:8,padding:"10px 14px",fontSize:13}}>⚠ {saveError}</div>}
              <div style={{padding:12,background:"#FEF9E7",borderRadius:10,border:"1px solid #FDE68A",fontSize:12,color:"#92400E"}}>⏱ Your account will be activated within <strong>30 minutes</strong> after verification.</div>
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>setStep("details")} style={{flex:1,background:"none",border:"1.5px solid #E5E7EB",borderRadius:12,padding:13,cursor:"pointer",fontWeight:600,fontSize:14,color:C.navy}}>← Back</button>
                <button onClick={handleConfirm} style={{flex:2,background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:12,padding:13,cursor:"pointer",fontWeight:700,fontSize:15}}>✓ Submit payment</button>
              </div>
            </>
          )}

          {step==="processing"&&(
            <div style={{textAlign:"center",padding:"32px 0"}}>
              <div style={{width:72,height:72,borderRadius:"50%",background:`${C.green}15`,margin:"0 auto 20px",display:"flex",alignItems:"center",justifyContent:"center"}}><Spinner size={40}/></div>
              <div style={{fontWeight:800,fontSize:18,color:C.navy,marginBottom:8}}>Saving to Supabase…</div>
              <div style={{fontSize:13,color:C.gray}}>Please wait</div>
            </div>
          )}

          {step==="receipt"&&receipt&&(
            <div style={{display:"flex",flexDirection:"column",gap:16}}>
              <div style={{textAlign:"center"}}>
                <div style={{width:72,height:72,borderRadius:"50%",background:"#DCFCE7",margin:"0 auto 16px",display:"flex",alignItems:"center",justifyContent:"center",fontSize:32}}>✅</div>
                <div style={{fontWeight:800,fontSize:20,color:C.navy}}>Payment submitted!</div>
                <div style={{fontSize:13,color:C.gray,marginTop:4}}>We'll verify and activate your plan within 30 minutes</div>
              </div>
              <div style={{border:"2px dashed #D1FAE5",borderRadius:16,overflow:"hidden"}}>
                <div style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,padding:"14px 18px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{color:"#fff",fontWeight:800,fontSize:14}}>🧾 PAYMENT RECEIPT</span>
                  <span style={{color:"rgba(255,255,255,0.7)",fontSize:11}}>EthioJobs Connect</span>
                </div>
                <div style={{padding:"16px 18px",background:"#fff",display:"flex",flexDirection:"column",gap:8}}>
                  {[["Reference",receipt.tx_ref],["Plan",receipt.plan_name],["Amount","ETB "+receipt.amount.toLocaleString()],["Method",receipt.method==="cbe"?"CBE Bank Transfer":"Telebirr"],["Submitted",fmtDate(receipt.created_at)],["Status",receipt.status]].map(([k,v])=>(
                    <div key={k} style={{display:"flex",justifyContent:"space-between",paddingBottom:7,borderBottom:"1px solid #F0FFF4"}}>
                      <span style={{fontSize:12,color:C.gray}}>{k}</span>
                      <span style={{fontSize:12,fontWeight:700,color:k==="Status"?"#92400E":C.navy}}>{v}</span>
                    </div>
                  ))}
                </div>
                <div style={{padding:"10px 18px",background:"#F0FFF4",fontSize:11,color:"#15803D",textAlign:"center"}}>📧 Confirmation email sent once payment is verified</div>
              </div>
              <button onClick={onClose} style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:12,padding:13,cursor:"pointer",fontWeight:700,fontSize:15}}>Done ✓</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SH({color,children}){
  return<div style={{fontSize:12,textTransform:"uppercase",letterSpacing:1.5,color,borderBottom:`2px solid ${color}`,paddingBottom:4,margin:"16px 0 10px",fontWeight:700}}>{children}</div>;
}

function CVBuilder({user,darkMode}){
  const[cv,setCv]=useState(DEFAULT_CV);
  const[template,setTemplate]=useState("modern");
  const[tab,setTab]=useState("edit");
  const[atsResult,setAtsResult]=useState(null);
  const[aiLoading,setAiLoading]=useState(false);
  const[aiSuggestion,setAiSuggestion]=useState("");
  const[savedAt,setSavedAt]=useState(null);
  const[dbLoading,setDbLoading]=useState(true);

  const cardBg=darkMode?C.navyLight:"#fff";
  const border=darkMode?"rgba(255,255,255,0.08)":"#E8EDF5";
  const textSec=darkMode?"#8892A4":C.gray;

  useEffect(()=>{
    if(!user){setDbLoading(false);return;}
    supabase.from("cv_drafts").select("*").eq("user_id",user.id).single()
      .then(({data})=>{if(data){setCv(data.cv_data);setTemplate(data.template||"modern");}setDbLoading(false);});
  },[user]);

  const saveDraft=useCallback(async()=>{
    if(!user) return;
    await supabase.from("cv_drafts").upsert({user_id:user.id,cv_data:cv,template,updated_at:new Date()},{onConflict:"user_id"});
    setSavedAt(new Date());
  },[cv,template,user]);

  useEffect(()=>{const t=setTimeout(saveDraft,1500);return()=>clearTimeout(t);},[cv,template,saveDraft]);

  const set=field=>e=>setCv(c=>({...c,[field]:e.target.value}));

  const runATS=async()=>{
    setAiLoading(true);setAtsResult(null);
    try{
      const raw=await callAI(
        [{role:"user",content:`Analyze this CV for ATS compatibility. Return ONLY this exact JSON with no other text:
{"score":78,"grade":"B+","strengths":["Clear job titles"],"improvements":["Add more keywords"],"keywords_missing":["SQL","Agile"]}
CV: Name:${cv.name} Title:${cv.title} Summary:${cv.summary} Skills:${cv.skills.join(",")} Experience:${cv.experience.map(e=>e.role+" at "+e.company+": "+e.bullets.join(";")).join("|")}`}],
        "You are an ATS optimization expert. Return only valid JSON, no markdown, no explanation."
      );
      setAtsResult(JSON.parse(raw.replace(/```json|```/g,"").trim()));
    }catch{setAtsResult({score:0,grade:"?",strengths:[],improvements:["Could not analyze — try again."],keywords_missing:[]});}
    setAiLoading(false);
  };

  const improveWithAI=async()=>{
    setAiLoading(true);setAiSuggestion("");
    try{
      const s=await callAI(
        [{role:"user",content:`Rewrite this CV summary for the Ethiopian job market. 2-3 sentences, professional, quantify where possible:\n"${cv.summary}"`}],
        "You are a professional CV writer specializing in the Ethiopian job market."
      );
      setAiSuggestion(s);
    }catch{setAiSuggestion("Could not generate suggestion. Please try again.");}
    setAiLoading(false);
  };

  const exportPDF=()=>{
    const win=window.open("","_blank");
    const accent=CV_TEMPLATES.find(t=>t.id===template)?.accent||C.green;
    win.document.write(`<!DOCTYPE html><html><head><title>${cv.name} - CV</title>
<style>body{font-family:'Segoe UI',sans-serif;margin:0;color:#1a1a1a}.page{max-width:780px;margin:0 auto;padding:40px}.header{background:${accent};color:white;padding:28px 32px;border-radius:8px 8px 0 0}.header h1{margin:0 0 4px;font-size:26px}.sub{opacity:.85;font-size:15px;margin:0 0 10px}.contact{display:flex;gap:16px;font-size:12px;opacity:.8;flex-wrap:wrap}.body{padding:24px 32px;background:#fff}h2{font-size:12px;text-transform:uppercase;letter-spacing:1.5px;color:${accent};border-bottom:2px solid ${accent};padding-bottom:4px;margin:20px 0 10px}.ei{margin-bottom:14px}.eh{display:flex;justify-content:space-between;align-items:baseline}.er{font-weight:700;font-size:14px}.ec{font-size:13px;color:#444;margin:2px 0 6px}.ep{font-size:12px;color:#666}ul{margin:4px 0;padding-left:18px}li{font-size:13px;margin-bottom:3px}.skills{display:flex;flex-wrap:wrap;gap:6px}.skill{background:${accent}18;color:${accent};border-radius:20px;padding:3px 12px;font-size:12px;font-weight:600}.tc{display:grid;grid-template-columns:1fr 1fr;gap:24px}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>
</head><body><div class="page">
<div class="header"><h1>${cv.name}</h1><div class="sub">${cv.title}</div><div class="contact">${cv.email?`<span>✉ ${cv.email}</span>`:""}${cv.phone?`<span>📞 ${cv.phone}</span>`:""}${cv.location?`<span>📍 ${cv.location}</span>`:""}</div></div>
<div class="body">
${cv.summary?`<h2>Professional Summary</h2><p style="font-size:13px;color:#333;line-height:1.6;margin:0">${cv.summary}</p>`:""}
<h2>Experience</h2>${cv.experience.filter(e=>e.company||e.role).map(e=>`<div class="ei"><div class="eh"><span class="er">${e.role}</span><span class="ep">${e.period}</span></div><div class="ec">${e.company}</div><ul>${e.bullets.filter(Boolean).map(b=>`<li>${b}</li>`).join("")}</ul></div>`).join("")}
<div class="tc"><div><h2>Education</h2>${cv.education.filter(e=>e.school||e.degree).map(e=>`<div class="ei"><div class="er">${e.degree}</div><div class="ec">${e.school}</div><div class="ep">${e.year}</div></div>`).join("")}<h2>Languages</h2><ul>${cv.languages.map(l=>`<li>${l}</li>`).join("")}</ul></div>
<div><h2>Skills</h2><div class="skills">${cv.skills.map(s=>`<span class="skill">${s}</span>`).join("")}</div></div></div></div></div>
<script>window.onload=()=>{window.print();}</script></body></html>`);
    win.document.close();
  };

  const inp={width:"100%",padding:"9px 12px",borderRadius:8,border:`1.5px solid ${border}`,fontSize:13,outline:"none",boxSizing:"border-box",background:cardBg,color:darkMode?"#F8FAFB":C.navy,fontFamily:"inherit"};

  if(dbLoading) return<div style={{display:"flex",alignItems:"center",justifyContent:"center",padding:60,gap:12}}><Spinner/><span>Loading your CV draft…</span></div>;

  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}>
        <div>
          <h2 style={{margin:"0 0 4px 0",fontSize:22,fontWeight:800}}>CV Builder</h2>
          <div style={{fontSize:13,color:textSec}}>{savedAt?`Saved to Supabase at ${savedAt.toLocaleTimeString()}`:"Edits auto-save to your account"}</div>
        </div>
        <button onClick={exportPDF} style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:10,padding:"9px 18px",cursor:"pointer",fontSize:13,fontWeight:700}}>📄 Export PDF</button>
      </div>

      <div style={{display:"flex",gap:2,background:darkMode?C.navy:"#F4F7FB",borderRadius:12,padding:4,width:"fit-content"}}>
        {[["edit","✏️ Edit"],["preview","👁 Preview"],["ai","✦ AI Tools"]].map(([id,label])=>(
          <button key={id} onClick={()=>setTab(id)} style={{padding:"8px 18px",borderRadius:8,border:"none",background:tab===id?(darkMode?C.navyLight:"#fff"):"none",color:tab===id?C.green:textSec,fontWeight:tab===id?700:400,cursor:"pointer",fontSize:14}}>{label}</button>
        ))}
      </div>

      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {CV_TEMPLATES.map(t=>(
          <button key={t.id} onClick={()=>setTemplate(t.id)} style={{padding:"6px 16px",borderRadius:20,border:`2px solid ${template===t.id?t.accent:border}`,background:template===t.id?t.accent+"18":"none",color:template===t.id?t.accent:textSec,fontWeight:700,cursor:"pointer",fontSize:13}}>{t.name}</button>
        ))}
      </div>

      {tab==="edit"&&(
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:16}}>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`,gridColumn:"1/-1"}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:12}}>Personal Info</div>
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10}}>
              {[["name","Full Name"],["title","Job Title"],["email","Email"],["phone","Phone"],["location","Location"]].map(([k,label])=>(
                <div key={k} style={{display:"flex",flexDirection:"column",gap:5}}>
                  <label style={{fontSize:12,fontWeight:600,color:textSec}}>{label}</label>
                  <input style={inp} value={cv[k]||""} onChange={set(k)}/>
                </div>
              ))}
            </div>
          </div>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`,gridColumn:"1/-1"}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:10}}>Professional Summary</div>
            <textarea style={{...inp,minHeight:80,resize:"vertical"}} value={cv.summary||""} onChange={set("summary")}/>
          </div>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`,gridColumn:"1/-1"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{fontWeight:700,fontSize:15}}>Experience</div>
              <button onClick={()=>setCv(c=>({...c,experience:[...c.experience,{company:"",role:"",period:"",bullets:[""]}]}))} style={{background:C.greenLight,color:C.green,border:"none",borderRadius:8,padding:"5px 12px",cursor:"pointer",fontSize:13,fontWeight:700}}>+ Add</button>
            </div>
            {cv.experience.map((exp,i)=>(
              <div key={i} style={{background:darkMode?C.navy:"#F8FAFF",borderRadius:12,padding:14,marginBottom:12,border:`1px solid ${border}`}}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:8}}>
                  <input style={inp} placeholder="Company" value={exp.company} onChange={e=>setCv(c=>{const ex=[...c.experience];ex[i]={...ex[i],company:e.target.value};return{...c,experience:ex};})}/>
                  <input style={inp} placeholder="Job Title" value={exp.role} onChange={e=>setCv(c=>{const ex=[...c.experience];ex[i]={...ex[i],role:e.target.value};return{...c,experience:ex};})}/>
                  <input style={{...inp,gridColumn:"1/-1"}} placeholder="2021 – Present" value={exp.period} onChange={e=>setCv(c=>{const ex=[...c.experience];ex[i]={...ex[i],period:e.target.value};return{...c,experience:ex};})}/>
                </div>
                {exp.bullets.map((b,j)=>(
                  <div key={j} style={{display:"flex",gap:6,marginBottom:6}}>
                    <input style={{...inp,flex:1}} placeholder={`Achievement ${j+1}`} value={b} onChange={e=>setCv(c=>{const ex=[...c.experience];ex[i]={...ex[i],bullets:ex[i].bullets.map((x,k)=>k===j?e.target.value:x)};return{...c,experience:ex};})}/>
                    <button onClick={()=>setCv(c=>{const ex=[...c.experience];ex[i]={...ex[i],bullets:ex[i].bullets.filter((_,k)=>k!==j)};return{...c,experience:ex};})} style={{background:"none",border:`1px solid ${border}`,borderRadius:8,padding:"0 10px",cursor:"pointer",color:C.red,fontSize:16}}>×</button>
                  </div>
                ))}
                <button onClick={()=>setCv(c=>{const ex=[...c.experience];ex[i]={...ex[i],bullets:[...ex[i].bullets,""]};return{...c,experience:ex};})} style={{background:"none",border:`1px dashed ${border}`,borderRadius:8,padding:"5px 12px",cursor:"pointer",color:textSec,fontSize:12}}>+ Add bullet</button>
              </div>
            ))}
          </div>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:10}}>Skills</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6,marginBottom:10}}>
              {cv.skills.map((s,i)=>(
                <span key={i} style={{background:C.greenLight,color:C.green,borderRadius:20,padding:"4px 12px",fontSize:13,fontWeight:600,display:"flex",alignItems:"center",gap:6}}>
                  {s}<button onClick={()=>setCv(c=>({...c,skills:c.skills.filter((_,k)=>k!==i)}))} style={{background:"none",border:"none",color:C.green,cursor:"pointer",fontSize:14,padding:0}}>×</button>
                </span>
              ))}
            </div>
            <input style={inp} placeholder="Add skill and press Enter" onKeyDown={e=>{if(e.key==="Enter"&&e.target.value.trim()){setCv(c=>({...c,skills:[...c.skills,e.target.value.trim()]}));e.target.value="";}}}/>
          </div>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`}}>
            <div style={{fontWeight:700,fontSize:15,marginBottom:10}}>Languages</div>
            {cv.languages.map((l,i)=>(
              <div key={i} style={{display:"flex",gap:6,marginBottom:6}}>
                <input style={{...inp,flex:1}} value={l} onChange={e=>setCv(c=>({...c,languages:c.languages.map((x,k)=>k===i?e.target.value:x)}))}/>
                <button onClick={()=>setCv(c=>({...c,languages:c.languages.filter((_,k)=>k!==i)}))} style={{background:"none",border:`1px solid ${border}`,borderRadius:8,padding:"0 10px",cursor:"pointer",color:C.red}}>×</button>
              </div>
            ))}
            <button onClick={()=>setCv(c=>({...c,languages:[...c.languages,""]}))} style={{background:"none",border:`1px dashed ${border}`,borderRadius:8,padding:"5px 12px",cursor:"pointer",color:textSec,fontSize:12}}>+ Add language</button>
          </div>
        </div>
      )}

      {tab==="preview"&&(()=>{
        const accent=CV_TEMPLATES.find(t=>t.id===template)?.accent||C.green;
        return(
          <div style={{background:"#fff",borderRadius:16,overflow:"hidden",boxShadow:"0 4px 24px rgba(0,0,0,0.10)",border:`1px solid ${border}`}}>
            <div style={{background:accent,color:"#fff",padding:"28px 32px"}}>
              <div style={{fontSize:26,fontWeight:800,marginBottom:4}}>{cv.name||"Your Name"}</div>
              <div style={{fontSize:15,opacity:.85,marginBottom:10}}>{cv.title}</div>
              <div style={{display:"flex",gap:20,fontSize:12,opacity:.8,flexWrap:"wrap"}}>
                {cv.email&&<span>✉ {cv.email}</span>}{cv.phone&&<span>📞 {cv.phone}</span>}{cv.location&&<span>📍 {cv.location}</span>}
              </div>
            </div>
            <div style={{padding:"24px 32px"}}>
              {cv.summary&&<><SH color={accent}>Professional Summary</SH><p style={{fontSize:13,color:"#333",lineHeight:1.7,margin:"0 0 8px"}}>{cv.summary}</p></>}
              <SH color={accent}>Experience</SH>
              {cv.experience.filter(e=>e.company||e.role).map((e,i)=>(
                <div key={i} style={{marginBottom:16}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"baseline"}}>
                    <div style={{fontWeight:700,fontSize:14}}>{e.role}</div>
                    <div style={{fontSize:12,color:"#666"}}>{e.period}</div>
                  </div>
                  <div style={{fontSize:13,color:"#444",margin:"2px 0 6px"}}>{e.company}</div>
                  <ul style={{margin:"4px 0",paddingLeft:18}}>{e.bullets.filter(Boolean).map((b,j)=><li key={j} style={{fontSize:13,color:"#333",marginBottom:3}}>{b}</li>)}</ul>
                </div>
              ))}
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:24}}>
                <div>
                  <SH color={accent}>Skills</SH>
                  <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{cv.skills.map((s,i)=><span key={i} style={{background:accent+"18",color:accent,borderRadius:20,padding:"3px 12px",fontSize:12,fontWeight:600}}>{s}</span>)}</div>
                  <SH color={accent}>Languages</SH>
                  <ul style={{margin:0,paddingLeft:18}}>{cv.languages.map((l,i)=><li key={i} style={{fontSize:13,color:"#333",marginBottom:3}}>{l}</li>)}</ul>
                </div>
                <div>
                  <SH color={accent}>Education</SH>
                  {cv.education.filter(e=>e.school||e.degree).map((e,i)=>(
                    <div key={i} style={{marginBottom:10}}>
                      <div style={{fontWeight:700,fontSize:13}}>{e.degree}</div>
                      <div style={{fontSize:13,color:"#444"}}>{e.school}</div>
                      <div style={{fontSize:12,color:"#666"}}>{e.year}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {tab==="ai"&&(
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div><div style={{fontWeight:700,fontSize:15}}>ATS Score</div><div style={{fontSize:13,color:textSec}}>Check how well your CV passes automated screening</div></div>
              <button onClick={runATS} disabled={aiLoading} style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:10,padding:"10px 20px",cursor:aiLoading?"wait":"pointer",fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:8}}>
                {aiLoading&&<Spinner size={14} color="#fff"/>}{aiLoading?"Analyzing…":"Analyze CV"}
              </button>
            </div>
            {atsResult&&(
              <div style={{display:"flex",flexDirection:"column",gap:12}}>
                <div style={{display:"flex",alignItems:"center",gap:20}}>
                  <div style={{width:80,height:80,borderRadius:"50%",background:`conic-gradient(${C.green} ${atsResult.score*3.6}deg,#E8EDF5 0)`,display:"flex",alignItems:"center",justifyContent:"center"}}>
                    <div style={{width:60,height:60,borderRadius:"50%",background:cardBg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>
                      <div style={{fontWeight:900,fontSize:18,color:C.green}}>{atsResult.score}</div>
                      <div style={{fontSize:10,color:textSec}}>/100</div>
                    </div>
                  </div>
                  <div><div style={{fontWeight:800,fontSize:22,color:C.green}}>{atsResult.grade}</div><div style={{fontSize:13,color:textSec}}>ATS Compatibility</div></div>
                </div>
                <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                  <div style={{background:"#F0FFF4",borderRadius:10,padding:14}}>
                    <div style={{fontWeight:700,fontSize:13,color:C.green,marginBottom:8}}>✓ Strengths</div>
                    {atsResult.strengths.map((s,i)=><div key={i} style={{fontSize:12,color:"#166534",marginBottom:4}}>• {s}</div>)}
                  </div>
                  <div style={{background:"#FEF2F2",borderRadius:10,padding:14}}>
                    <div style={{fontWeight:700,fontSize:13,color:"#991B1B",marginBottom:8}}>⚠ Improvements</div>
                    {atsResult.improvements.map((s,i)=><div key={i} style={{fontSize:12,color:"#7F1D1D",marginBottom:4}}>• {s}</div>)}
                  </div>
                </div>
                {atsResult.keywords_missing?.length>0&&(
                  <div style={{background:"#FFF7ED",borderRadius:10,padding:14}}>
                    <div style={{fontWeight:700,fontSize:13,color:"#92400E",marginBottom:8}}>🔑 Missing keywords</div>
                    <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{atsResult.keywords_missing.map((k,i)=><span key={i} style={{background:"#FEF3C7",color:"#92400E",borderRadius:20,padding:"2px 10px",fontSize:12}}>{k}</span>)}</div>
                  </div>
                )}
              </div>
            )}
          </div>
          <div style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div><div style={{fontWeight:700,fontSize:15}}>AI Summary Rewrite</div><div style={{fontSize:13,color:textSec}}>Let AI improve your professional summary</div></div>
              <button onClick={improveWithAI} disabled={aiLoading} style={{background:`linear-gradient(135deg,${C.navyMid},${C.navy})`,color:"#fff",border:"none",borderRadius:10,padding:"10px 20px",cursor:aiLoading?"wait":"pointer",fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:8}}>
                {aiLoading&&<Spinner size={14} color="#fff"/>}{aiLoading?"Writing…":"✦ Improve"}
              </button>
            </div>
            <div style={{background:darkMode?C.navy:"#F8FAFF",borderRadius:10,padding:14,fontSize:13,lineHeight:1.7,marginBottom:12}}>{cv.summary||<span style={{color:textSec,fontStyle:"italic"}}>No summary yet.</span>}</div>
            {aiSuggestion&&(
              <>
                <div style={{background:"#F0FDF4",borderRadius:10,padding:14,fontSize:13,color:"#166534",lineHeight:1.7,marginBottom:10}}>
                  <div style={{fontSize:11,color:"#15803D",fontWeight:700,marginBottom:6}}>✦ AI SUGGESTION</div>{aiSuggestion}
                </div>
                <button onClick={()=>{setCv(c=>({...c,summary:aiSuggestion}));setAiSuggestion("");}} style={{background:C.greenLight,color:C.green,border:`1px solid ${C.green}44`,borderRadius:10,padding:"9px 18px",cursor:"pointer",fontWeight:700,fontSize:13}}>✓ Use this suggestion</button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function EthioJobsConnect(){
  const auth=useSupabase();
  const{user,profile,loading:authLoading}=auth;

  const[activeNav,setActiveNav]=useState("dashboard");
  const[jobs,setJobs]=useState([]);
  const[jobsLoading,setJobsLoading]=useState(true);
  const[savedJobIds,setSavedJobIds]=useState([]);
  const[applications,setApplications]=useState([]);
  const[transactions,setTransactions]=useState([]);
  const[subscription,setSubscription]=useState(null);
  const[showAIChat,setShowAIChat]=useState(false);
  const[showAuth,setShowAuth]=useState(null);
  const[searchQuery,setSearchQuery]=useState("");
  const[filterCat,setFilterCat]=useState("All");
  const[darkMode,setDarkMode]=useState(false);
  const[lang,setLang]=useState("EN");
  const[sidebarOpen,setSidebarOpen]=useState(true);
  const[payPlan,setPayPlan]=useState(null);
  const[applyJob,setApplyJob]=useState(null);
  const[applyNote,setApplyNote]=useState("");
  const[applyLoading,setApplyLoading]=useState(false);

  const bg=darkMode?C.dark:"#F4F7FB";
  const cardBg=darkMode?C.navyLight:"#fff";
  const textSec=darkMode?"#8892A4":C.gray;
  const border=darkMode?"rgba(255,255,255,0.08)":"#E8EDF5";

  useEffect(()=>{
    supabase.from("jobs").select("*").eq("active",true).order("created_at",{ascending:false})
      .then(({data})=>{if(data)setJobs(data);setJobsLoading(false);});
  },[]);

  useEffect(()=>{
    if(!user){setSavedJobIds([]);setApplications([]);setTransactions([]);setSubscription(null);return;}
    supabase.from("saved_jobs").select("job_id").eq("user_id",user.id).then(({data})=>{if(data)setSavedJobIds(data.map(r=>r.job_id));});
    supabase.from("applications").select("*,jobs(title,company,color,logo)").eq("user_id",user.id).order("created_at",{ascending:false}).then(({data})=>{if(data)setApplications(data);});
    supabase.from("transactions").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).then(({data})=>{if(data)setTransactions(data);});
    supabase.from("subscriptions").select("*").eq("user_id",user.id).single().then(({data})=>setSubscription(data));
  },[user]);

  useEffect(()=>{
    if(!user) return;
    const ch=supabase.channel("user-live")
      .on("postgres_changes",{event:"UPDATE",schema:"public",table:"transactions",filter:`user_id=eq.${user.id}`},p=>{setTransactions(t=>t.map(tx=>tx.id===p.new.id?p.new:tx));})
      .on("postgres_changes",{event:"INSERT",schema:"public",table:"subscriptions",filter:`user_id=eq.${user.id}`},p=>{setSubscription(p.new);})
      .on("postgres_changes",{event:"UPDATE",schema:"public",table:"subscriptions",filter:`user_id=eq.${user.id}`},p=>{setSubscription(p.new);})
      .subscribe();
    return()=>supabase.removeChannel(ch);
  },[user]);

  const toggleSave=async(jobId)=>{
    if(!user){setShowAuth("login");return;}
    const isSaved=savedJobIds.includes(jobId);
    if(isSaved){await supabase.from("saved_jobs").delete().eq("user_id",user.id).eq("job_id",jobId);setSavedJobIds(s=>s.filter(id=>id!==jobId));}
    else{await supabase.from("saved_jobs").insert({user_id:user.id,job_id:jobId});setSavedJobIds(s=>[...s,jobId]);}
  };

  const handleApply=async()=>{
    if(!applyJob) return;
    setApplyLoading(true);
    const{error}=await supabase.from("applications").insert({user_id:user.id,job_id:applyJob.id,cover_letter:applyNote,status:"Pending"});
    if(!error){
      setApplications(a=>[{job_id:applyJob.id,jobs:{title:applyJob.title,company:applyJob.company,color:applyJob.color,logo:applyJob.logo},status:"Pending",created_at:new Date().toISOString()},...a]);
      await supabase.from("jobs").update({applicants:(applyJob.applicants||0)+1}).eq("id",applyJob.id);
    }
    setApplyLoading(false);setApplyJob(null);setApplyNote("");
    if(!error)setActiveNav("applications");
  };

  const handleNavClick=(id)=>{
    if(!user&&["applications","ai","cv","payments","profile"].includes(id)){setShowAuth("login");return;}
    setActiveNav(id);
  };

  const filteredJobs=jobs.filter(j=>(filterCat==="All"||j.category===filterCat)&&(searchQuery===""||j.title.toLowerCase().includes(searchQuery.toLowerCase())||j.company.toLowerCase().includes(searchQuery.toLowerCase())));
  const initials=profile?.full_name?.split(" ").map(n=>n[0]).slice(0,2).join("").toUpperCase()||user?.email?.slice(0,2).toUpperCase()||"?";

  if(authLoading) return(
    <div style={{display:"flex",alignItems:"center",justifyContent:"center",minHeight:"100vh",background:bg,gap:14,flexDirection:"column"}}>
      <div style={{width:48,height:48,borderRadius:12,background:`linear-gradient(135deg,${C.green},${C.yellow})`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.navy,fontSize:18}}>EJ</div>
      <Spinner size={28}/><div style={{fontSize:14,color:C.gray}}>Loading EthioJobs Connect…</div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  return(
    <div style={{fontFamily:"'Inter','Segoe UI',system-ui,sans-serif",background:bg,minHeight:"100vh",display:"flex",color:darkMode?"#F8FAFB":C.navy,transition:"background 0.3s"}}>

      {/* Sidebar */}
      <div style={{width:sidebarOpen?220:64,background:C.navy,flexShrink:0,display:"flex",flexDirection:"column",transition:"width 0.3s",overflow:"hidden",position:"sticky",top:0,height:"100vh",zIndex:100}}>
        <div style={{padding:"20px 16px",borderBottom:"1px solid rgba(255,255,255,0.08)",display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:36,height:36,borderRadius:10,background:`linear-gradient(135deg,${C.green},${C.yellow})`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,color:C.navy,fontSize:14,flexShrink:0}}>EJ</div>
          {sidebarOpen&&<div><div style={{color:"#fff",fontWeight:800,fontSize:14,whiteSpace:"nowrap"}}>EthioJobs</div><div style={{color:C.green,fontSize:10,fontWeight:600}}>Connect</div></div>}
        </div>
        <nav style={{flex:1,padding:"12px 8px",display:"flex",flexDirection:"column",gap:2,overflowY:"auto"}}>
          {NAV_ITEMS.map(item=>(
            <button key={item.id} onClick={()=>handleNavClick(item.id)}
              style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,background:activeNav===item.id?`linear-gradient(135deg,${C.green}22,${C.green}11)`:"none",border:activeNav===item.id?`1px solid ${C.green}44`:"1px solid transparent",color:activeNav===item.id?C.green:"rgba(255,255,255,0.6)",cursor:"pointer",textAlign:"left",fontSize:14,fontWeight:activeNav===item.id?700:400,transition:"all 0.2s",whiteSpace:"nowrap",overflow:"hidden"}}>
              <span style={{fontSize:16,flexShrink:0}}>{item.icon}</span>
              {sidebarOpen&&item.label}
              {item.id==="pricing"&&sidebarOpen&&<span style={{marginLeft:"auto",background:C.yellow,color:C.navy,fontSize:9,fontWeight:800,borderRadius:4,padding:"1px 5px"}}>NEW</span>}
            </button>
          ))}
        </nav>
        <div style={{padding:12,borderTop:"1px solid rgba(255,255,255,0.08)"}}>
          {user?(
            <div style={{display:"flex",alignItems:"center",gap:8}}>
              <div style={{width:30,height:30,borderRadius:"50%",background:`linear-gradient(135deg,${C.green},${C.yellow})`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,color:C.navy,fontSize:11,flexShrink:0}}>{initials}</div>
              {sidebarOpen&&<div style={{flex:1,minWidth:0}}><div style={{color:"#fff",fontSize:12,fontWeight:700,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{profile?.full_name||user.email}</div><button onClick={auth.signOut} style={{background:"none",border:"none",color:"rgba(255,255,255,0.4)",fontSize:11,cursor:"pointer",padding:0}}>Sign out</button></div>}
            </div>
          ):(
            <button onClick={()=>setShowAuth("login")} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",borderRadius:10,background:`${C.green}22`,border:`1px solid ${C.green}44`,color:C.green,cursor:"pointer",width:"100%",fontSize:13,fontWeight:700}}>
              <span>🔑</span>{sidebarOpen&&"Sign in"}
            </button>
          )}
        </div>
        <div style={{padding:"8px",borderTop:"1px solid rgba(255,255,255,0.06)"}}>
          <button onClick={()=>setSidebarOpen(s=>!s)} style={{display:"flex",alignItems:"center",gap:12,padding:"10px 12px",borderRadius:10,background:"none",border:"none",color:"rgba(255,255,255,0.4)",cursor:"pointer",width:"100%",fontSize:14}}>
            <span>{sidebarOpen?"◀":"▶"}</span>{sidebarOpen&&"Collapse"}
          </button>
        </div>
      </div>

      {/* Main */}
      <div style={{flex:1,display:"flex",flexDirection:"column",minWidth:0}}>
        <div style={{background:cardBg,borderBottom:`1px solid ${border}`,padding:"12px 24px",display:"flex",alignItems:"center",gap:16,position:"sticky",top:0,zIndex:50}}>
          <div style={{flex:1,maxWidth:480,position:"relative"}}>
            <span style={{position:"absolute",left:12,top:"50%",transform:"translateY(-50%)",color:textSec,fontSize:16}}>🔍</span>
            <input value={searchQuery} onChange={e=>setSearchQuery(e.target.value)} placeholder="Search jobs, companies…" style={{width:"100%",padding:"9px 12px 9px 38px",borderRadius:10,border:`1.5px solid ${border}`,background:bg,color:darkMode?"#F8FAFB":C.navy,fontSize:14,outline:"none",boxSizing:"border-box",fontFamily:"inherit"}}/>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10,marginLeft:"auto"}}>
            {subscription?.status==="active"&&<div style={{background:`${C.green}15`,border:`1px solid ${C.green}44`,borderRadius:8,padding:"5px 12px",fontSize:12,fontWeight:700,color:C.green}}>✓ {subscription.plan_name}</div>}
            <div style={{display:"flex",background:bg,borderRadius:8,border:`1px solid ${border}`,overflow:"hidden"}}>
              {["EN","አማ","Or"].map(l=><button key={l} onClick={()=>setLang(l)} style={{padding:"6px 10px",border:"none",background:lang===l?C.green:"none",color:lang===l?"#fff":textSec,cursor:"pointer",fontSize:11,fontWeight:700}}>{l}</button>)}
            </div>
            <button onClick={()=>setDarkMode(d=>!d)} style={{background:bg,border:`1px solid ${border}`,borderRadius:8,padding:"7px 10px",cursor:"pointer",fontSize:16}}>{darkMode?"☀️":"🌙"}</button>
            <button onClick={()=>setShowAIChat(true)} style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:10,padding:"8px 16px",cursor:"pointer",fontWeight:700,fontSize:13}}>✦ AI Assistant</button>
            {user
              ?<div onClick={()=>handleNavClick("profile")} style={{width:36,height:36,borderRadius:"50%",background:`linear-gradient(135deg,${C.green},${C.yellow})`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,color:C.navy,fontSize:13,cursor:"pointer"}}>{initials}</div>
              :<button onClick={()=>setShowAuth("login")} style={{background:`linear-gradient(135deg,${C.navy},${C.navyMid})`,color:"#fff",border:"none",borderRadius:10,padding:"8px 16px",cursor:"pointer",fontWeight:700,fontSize:13}}>Sign in</button>
            }
          </div>
        </div>

        <div style={{flex:1,padding:24,overflowY:"auto"}}>

          {activeNav==="dashboard"&&(
            <div style={{display:"flex",flexDirection:"column",gap:24}}>
              <div style={{borderRadius:20,background:`linear-gradient(135deg,${C.navy} 0%,${C.navyMid} 60%,#0D3B22 100%)`,padding:"28px 32px",position:"relative",overflow:"hidden"}}>
                <div style={{position:"absolute",top:-40,right:-40,width:200,height:200,borderRadius:"50%",background:`${C.green}15`}}/>
                <div style={{position:"relative",zIndex:1}}>
                  <div style={{color:C.yellow,fontWeight:700,fontSize:12,letterSpacing:2,marginBottom:6}}>WELCOME BACK</div>
                  <h1 style={{color:"#fff",fontSize:26,fontWeight:800,margin:"0 0 6px 0"}}>{profile?.full_name||"Guest"} 👋</h1>
                  <p style={{color:"rgba(255,255,255,0.6)",margin:"0 0 20px 0",fontSize:14}}>{user?"Your profile is live. Browse jobs or use AI tools to get ahead.":"Sign in to track applications, use AI tools, and unlock your career potential."}</p>
                  <div style={{display:"flex",gap:12,flexWrap:"wrap"}}>
                    <button onClick={()=>setActiveNav("jobs")} style={{background:C.green,color:"#fff",border:"none",borderRadius:10,padding:"10px 20px",cursor:"pointer",fontWeight:700,fontSize:14}}>Browse Jobs</button>
                    {!user?<button onClick={()=>setShowAuth("register")} style={{background:"rgba(255,201,9,0.15)",color:C.yellow,border:"1px solid rgba(252,221,9,0.4)",borderRadius:10,padding:"10px 20px",cursor:"pointer",fontWeight:600,fontSize:14}}>🔑 Create free account</button>
                    :<button onClick={()=>setActiveNav("pricing")} style={{background:"rgba(255,201,9,0.15)",color:C.yellow,border:"1px solid rgba(252,221,9,0.4)",borderRadius:10,padding:"10px 20px",cursor:"pointer",fontWeight:600,fontSize:14}}>💳 Upgrade Plan</button>}
                  </div>
                </div>
              </div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))",gap:16}}>
                {STATS_STATIC.map(s=>(
                  <div key={s.label} style={{background:cardBg,borderRadius:14,padding:18,border:`1px solid ${border}`}}>
                    <div style={{fontSize:24,fontWeight:800,color:C.green}}><AnimatedNumber target={s.value}/></div>
                    <div style={{color:textSec,fontSize:12,marginTop:2}}>{s.label}</div>
                    <div style={{color:"#27AE60",fontSize:11,fontWeight:700,marginTop:4}}>{s.trend} this month</div>
                  </div>
                ))}
              </div>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
                <div style={{background:cardBg,borderRadius:16,padding:20,border:`1px solid ${border}`}}>
                  <div style={{fontWeight:700,fontSize:15,marginBottom:14}}>Recent Applications</div>
                  {applications.length===0
                    ?<div style={{color:textSec,fontSize:13,padding:"12px 0"}}>No applications yet. <button onClick={()=>setActiveNav("jobs")} style={{background:"none",border:"none",color:C.green,cursor:"pointer",fontWeight:700}}>Browse jobs →</button></div>
                    :applications.slice(0,3).map((a,i)=>(
                      <div key={i} style={{display:"flex",gap:12,alignItems:"center",padding:"10px 0",borderBottom:i<Math.min(applications.length,3)-1?`1px solid ${border}`:"none"}}>
                        <div style={{width:36,height:36,borderRadius:8,background:a.jobs?.color||C.green,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:800,fontSize:11,flexShrink:0}}>{a.jobs?.logo||"??"}</div>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontWeight:700,fontSize:13,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{a.jobs?.title}</div>
                          <div style={{color:textSec,fontSize:12}}>{a.jobs?.company}</div>
                        </div>
                        <span style={{background:STATUS_COLORS[a.status]?.bg,color:STATUS_COLORS[a.status]?.text,borderRadius:20,padding:"3px 10px",fontSize:11,fontWeight:700,whiteSpace:"nowrap"}}>{a.status}</span>
                      </div>
                    ))
                  }
                </div>
                <div style={{background:cardBg,borderRadius:16,padding:20,border:`1px solid ${border}`}}>
                  <div style={{fontWeight:700,fontSize:15,marginBottom:14}}>Job Categories</div>
                  {CATEGORIES.slice(0,5).map(cat=>(
                    <div key={cat.name} onClick={()=>{setFilterCat(cat.name);setActiveNav("jobs");}} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"8px 0",borderBottom:`1px solid ${border}`,cursor:"pointer"}}>
                      <span style={{fontSize:13}}>{cat.icon} {cat.name}</span>
                      <span style={{background:C.greenLight,color:C.green,borderRadius:20,padding:"2px 10px",fontSize:12,fontWeight:700}}>{cat.count}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeNav==="jobs"&&(
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <h2 style={{margin:0,fontSize:22,fontWeight:800}}>Find Jobs</h2>
                <span style={{color:textSec,fontSize:14}}>{jobsLoading?"Loading…":`${filteredJobs.length} jobs found`}</span>
              </div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
                {["All",...CATEGORIES.map(c=>c.name)].map(cat=>(
                  <button key={cat} onClick={()=>setFilterCat(cat)} style={{padding:"6px 16px",borderRadius:20,border:`1.5px solid ${filterCat===cat?C.green:border}`,background:filterCat===cat?C.greenLight:"none",color:filterCat===cat?C.green:textSec,cursor:"pointer",fontSize:13,fontWeight:filterCat===cat?700:400}}>{cat}</button>
                ))}
              </div>
              {jobsLoading?<div style={{display:"flex",justifyContent:"center",padding:40}}><Spinner size={32}/></div>
                :<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:16}}>
                  {filteredJobs.map(job=><JobCard key={job.id} job={job} saved={savedJobIds.includes(job.id)} onSave={toggleSave} onApply={user?setApplyJob:null}/>)}
                </div>
              }
            </div>
          )}

          {activeNav==="applications"&&(
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <h2 style={{margin:0,fontSize:22,fontWeight:800}}>My Applications</h2>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))",gap:12}}>
                {[["Total",applications.length,"📋"],["Interviews",applications.filter(a=>a.status==="Interview").length,"🎤"],["Shortlisted",applications.filter(a=>a.status==="Shortlisted").length,"⭐"],["Pending",applications.filter(a=>a.status==="Pending").length,"⏳"]].map(([l,v,i])=>(
                  <div key={l} style={{background:cardBg,borderRadius:14,padding:"16px 20px",border:`1px solid ${border}`}}>
                    <div style={{fontSize:22}}>{i}</div><div style={{fontWeight:800,fontSize:22,color:C.green}}>{v}</div><div style={{color:textSec,fontSize:13}}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{background:cardBg,borderRadius:16,border:`1px solid ${border}`,overflow:"hidden"}}>
                {applications.length===0
                  ?<div style={{padding:40,textAlign:"center",color:textSec}}>No applications yet. <button onClick={()=>setActiveNav("jobs")} style={{background:"none",border:"none",color:C.green,cursor:"pointer",fontWeight:700}}>Start applying →</button></div>
                  :applications.map((a,i)=>(
                    <div key={i} style={{display:"flex",gap:14,alignItems:"center",padding:"14px 20px",borderBottom:i<applications.length-1?`1px solid ${border}`:"none"}}>
                      <div style={{width:42,height:42,borderRadius:10,background:a.jobs?.color||C.green,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontWeight:800,fontSize:12,flexShrink:0}}>{a.jobs?.logo||"??"}</div>
                      <div style={{flex:1,minWidth:0}}>
                        <div style={{fontWeight:700,fontSize:14,marginBottom:2}}>{a.jobs?.title}</div>
                        <div style={{color:textSec,fontSize:13}}>{a.jobs?.company} · {timeAgo(a.created_at)}</div>
                      </div>
                      <span style={{background:STATUS_COLORS[a.status]?.bg,color:STATUS_COLORS[a.status]?.text,borderRadius:20,padding:"4px 12px",fontSize:12,fontWeight:700,whiteSpace:"nowrap"}}>{a.status}</span>
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {activeNav==="ai"&&(
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <div><h2 style={{margin:"0 0 4px 0",fontSize:22,fontWeight:800}}>AI Career Tools</h2><p style={{margin:0,color:textSec,fontSize:14}}>Supercharge your job search with AI-powered tools</p></div>
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:16}}>
                {AI_TOOLS.map(tool=>(
                  <div key={tool.title} onClick={()=>setShowAIChat(true)} style={{background:cardBg,borderRadius:16,padding:24,border:`1px solid ${border}`,cursor:"pointer",transition:"all 0.2s"}}
                    onMouseEnter={e=>{e.currentTarget.style.borderColor=tool.color;e.currentTarget.style.transform="translateY(-2px)";e.currentTarget.style.boxShadow=`0 8px 24px ${tool.color}20`;}}
                    onMouseLeave={e=>{e.currentTarget.style.borderColor=border;e.currentTarget.style.transform="none";e.currentTarget.style.boxShadow="none";}}>
                    <div style={{width:48,height:48,borderRadius:12,background:`${tool.color}18`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,marginBottom:14}}>{tool.icon}</div>
                    <div style={{fontWeight:700,fontSize:15,marginBottom:6}}>{tool.title}</div>
                    <div style={{color:textSec,fontSize:13,lineHeight:1.5}}>{tool.desc}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeNav==="cv"&&<CVBuilder user={user} darkMode={darkMode}/>}

          {activeNav==="saved"&&(
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <h2 style={{margin:0,fontSize:22,fontWeight:800}}>Saved Jobs</h2>
              {savedJobIds.length===0
                ?<div style={{background:cardBg,borderRadius:16,padding:40,border:`2px dashed ${border}`,textAlign:"center"}}><div style={{fontSize:40,marginBottom:12}}>♡</div><div style={{fontWeight:700,fontSize:16,marginBottom:6}}>No saved jobs yet</div><div style={{color:textSec,fontSize:14}}>Tap the heart icon on any job to save it here</div></div>
                :<div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(320px,1fr))",gap:16}}>{jobs.filter(j=>savedJobIds.includes(j.id)).map(job=><JobCard key={job.id} job={job} saved onSave={toggleSave} onApply={user?setApplyJob:null}/>)}</div>
              }
            </div>
          )}

          {activeNav==="pricing"&&(
            <div style={{display:"flex",flexDirection:"column",gap:24}}>
              <div style={{textAlign:"center"}}><h2 style={{margin:"0 0 8px 0",fontSize:24,fontWeight:800}}>Choose your plan</h2><p style={{margin:0,color:textSec,fontSize:15}}>Unlock premium features to accelerate your career</p></div>
              <div>
                <div style={{fontSize:13,fontWeight:700,color:textSec,letterSpacing:1,marginBottom:14,textTransform:"uppercase"}}>For Job Seekers</div>
                <div style={{maxWidth:380}}>
                  {PLANS.filter(p=>p.role==="seeker").map(plan=>(
                    <div key={plan.id} style={{background:cardBg,borderRadius:20,padding:28,border:`2px solid ${C.green}`,boxShadow:`0 8px 32px ${C.green}20`}}>
                      <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:20}}>
                        <div><div style={{fontWeight:800,fontSize:20}}>{plan.name}</div><div style={{color:textSec,fontSize:13,marginTop:2}}>Unlock your career potential</div></div>
                        <div style={{textAlign:"right"}}><div style={{fontSize:28,fontWeight:900,color:C.green}}>ETB {plan.price.toLocaleString()}</div><div style={{fontSize:12,color:textSec}}>per month</div></div>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:24}}>{plan.features.map(f=><div key={f} style={{display:"flex",alignItems:"center",gap:10,fontSize:14}}><span style={{color:C.green,fontWeight:700}}>✓</span>{f}</div>)}</div>
                      <button onClick={()=>{if(!user){setShowAuth("login");return;}setPayPlan(plan);}} style={{width:"100%",background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:12,padding:"14px",cursor:"pointer",fontWeight:800,fontSize:15}}>💳 Subscribe Now — ETB {plan.price.toLocaleString()}/mo</button>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div style={{fontSize:13,fontWeight:700,color:textSec,letterSpacing:1,marginBottom:14,textTransform:"uppercase"}}>For Employers</div>
                <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(280px,1fr))",gap:20}}>
                  {PLANS.filter(p=>p.role==="employer").map(plan=>(
                    <div key={plan.id} style={{background:cardBg,borderRadius:20,padding:24,border:`2px solid ${plan.color===C.purple?C.purple:plan.color===C.green?C.green:border}`,position:"relative",transition:"all 0.2s"}}
                      onMouseEnter={e=>{e.currentTarget.style.transform="translateY(-4px)";e.currentTarget.style.boxShadow=`0 12px 40px ${plan.color}25`;}}
                      onMouseLeave={e=>{e.currentTarget.style.transform="none";e.currentTarget.style.boxShadow="none";}}>
                      {plan.badge&&<div style={{position:"absolute",top:-1,right:20,background:plan.color===C.purple?C.purple:plan.color===C.green?C.green:C.yellow,color:"#fff",fontSize:10,fontWeight:800,padding:"3px 10px",borderBottomLeftRadius:8,borderBottomRightRadius:8,letterSpacing:1}}>{plan.badge}</div>}
                      <div style={{marginBottom:16}}><div style={{fontWeight:800,fontSize:17,marginBottom:2}}>{plan.name}</div><div style={{display:"flex",alignItems:"baseline",gap:4}}><span style={{fontSize:26,fontWeight:900,color:plan.color}}>ETB {plan.price.toLocaleString()}</span><span style={{fontSize:12,color:textSec}}>/month</span></div></div>
                      <div style={{display:"flex",flexDirection:"column",gap:7,marginBottom:20}}>{plan.features.map(f=><div key={f} style={{display:"flex",alignItems:"center",gap:8,fontSize:13}}><span style={{color:plan.color,fontWeight:700,fontSize:12}}>✓</span>{f}</div>)}</div>
                      <button onClick={()=>{if(!user){setShowAuth("login");return;}setPayPlan(plan);}} style={{width:"100%",background:plan.color,color:"#fff",border:"none",borderRadius:10,padding:"12px",cursor:"pointer",fontWeight:700,fontSize:14}}>Get {plan.name} →</button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeNav==="payments"&&(
            <div style={{display:"flex",flexDirection:"column",gap:20}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div><h2 style={{margin:"0 0 4px 0",fontSize:22,fontWeight:800}}>My Payments</h2><p style={{margin:0,color:textSec,fontSize:14}}>Live from Supabase · Updates in real time</p></div>
                <button onClick={()=>setActiveNav("pricing")} style={{background:C.green,color:"#fff",border:"none",borderRadius:10,padding:"10px 18px",cursor:"pointer",fontWeight:700,fontSize:14}}>+ New Payment</button>
              </div>
              {subscription?(
                <div style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,borderRadius:16,padding:"20px 24px",color:"#fff"}}>
                  <div style={{fontSize:12,color:"rgba(255,255,255,0.7)",marginBottom:4}}>ACTIVE PLAN</div>
                  <div style={{fontWeight:800,fontSize:20}}>{subscription.plan_name}</div>
                  <div style={{display:"flex",gap:20,marginTop:12,flexWrap:"wrap"}}>
                    <div><div style={{fontSize:11,color:"rgba(255,255,255,0.6)"}}>Status</div><div style={{fontWeight:700,fontSize:14}}>✓ {subscription.status}</div></div>
                    <div><div style={{fontSize:11,color:"rgba(255,255,255,0.6)"}}>Expires</div><div style={{fontWeight:700,fontSize:14}}>{new Date(subscription.expires_at).toLocaleDateString()}</div></div>
                  </div>
                </div>
              ):(
                <div style={{background:cardBg,borderRadius:16,padding:32,border:`2px dashed ${border}`,textAlign:"center"}}>
                  <div style={{fontSize:40,marginBottom:12}}>💳</div>
                  <div style={{fontWeight:700,fontSize:16,marginBottom:6}}>No active plan</div>
                  <div style={{color:textSec,fontSize:14,marginBottom:16}}>Upgrade to access premium features</div>
                  <button onClick={()=>setActiveNav("pricing")} style={{background:C.green,color:"#fff",border:"none",borderRadius:10,padding:"10px 24px",cursor:"pointer",fontWeight:700}}>View Plans →</button>
                </div>
              )}
              {transactions.length>0&&(
                <div style={{background:cardBg,borderRadius:16,border:`1px solid ${border}`,overflow:"hidden"}}>
                  <div style={{padding:"16px 20px",borderBottom:`1px solid ${border}`,fontWeight:700,fontSize:15}}>Transaction History</div>
                  <div style={{overflowX:"auto"}}>
                    <table style={{width:"100%",borderCollapse:"collapse"}}>
                      <thead><tr style={{background:bg}}>{["Reference","Plan","Amount","Method","Date","Status"].map(h=><th key={h} style={{padding:"10px 16px",textAlign:"left",fontSize:12,color:textSec,fontWeight:700}}>{h}</th>)}</tr></thead>
                      <tbody>
                        {transactions.map((tx,i)=>(
                          <tr key={i} style={{borderTop:`1px solid ${border}`}}>
                            <td style={{padding:"12px 16px",fontSize:12,fontWeight:700,color:C.navy,fontFamily:"monospace"}}>{tx.tx_ref}</td>
                            <td style={{padding:"12px 16px",fontSize:13}}>{tx.plan_name}</td>
                            <td style={{padding:"12px 16px",fontSize:13,fontWeight:700,color:C.green}}>ETB {tx.amount.toLocaleString()}</td>
                            <td style={{padding:"12px 16px"}}><span style={{background:tx.method==="cbe"?`${C.cbe}15`:`${C.telebirr}15`,color:tx.method==="cbe"?C.cbe:C.telebirr,borderRadius:20,padding:"3px 10px",fontSize:12,fontWeight:600}}>{tx.method==="cbe"?"🏦 CBE":"📱 Telebirr"}</span></td>
                            <td style={{padding:"12px 16px",fontSize:12,color:textSec}}>{fmtDate(tx.created_at)}</td>
                            <td style={{padding:"12px 16px"}}><span style={{background:tx.status==="Verified"?"#DCFCE7":tx.status==="Rejected"?"#FEE2E2":"#FEF9E7",color:tx.status==="Verified"?"#166534":tx.status==="Rejected"?"#991B1B":"#92400E",borderRadius:20,padding:"3px 10px",fontSize:12,fontWeight:700}}>{tx.status==="Verified"?"✓":tx.status==="Rejected"?"✕":"⏳"} {tx.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeNav==="profile"&&(
            <div style={{display:"flex",flexDirection:"column",gap:20,maxWidth:720}}>
              <h2 style={{margin:0,fontSize:22,fontWeight:800}}>My Profile</h2>
              <div style={{background:cardBg,borderRadius:16,border:`1px solid ${border}`,overflow:"hidden"}}>
                <div style={{height:100,background:`linear-gradient(135deg,${C.green},${C.navyMid})`}}/>
                <div style={{padding:"0 24px 24px",marginTop:-40}}>
                  <div style={{width:72,height:72,borderRadius:"50%",background:`linear-gradient(135deg,${C.green},${C.yellow})`,display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:24,color:C.navy,border:"4px solid "+cardBg,marginBottom:12}}>{initials}</div>
                  <h3 style={{margin:"0 0 2px 0",fontSize:20,fontWeight:800}}>{profile?.full_name||user?.email}</h3>
                  <div style={{color:C.green,fontWeight:600,fontSize:14}}>{profile?.title||"Add your job title"}</div>
                  <div style={{color:textSec,fontSize:13,marginTop:2}}>📍 {profile?.city||"Add your city"}, Ethiopia</div>
                </div>
              </div>
              {[
                {label:"Personal Details",fields:[["Full Name",profile?.full_name||"—"],["Email",user?.email||"—"],["Phone",profile?.phone||"—"],["City",profile?.city||"—"]]},
                {label:"Skills",fields:[["Technical",(profile?.skills||[]).join(", ")||"—"]]},
              ].map(section=>(
                <div key={section.label} style={{background:cardBg,borderRadius:16,padding:"20px 24px",border:`1px solid ${border}`}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:16}}>
                    <h3 style={{margin:0,fontSize:15,fontWeight:700}}>{section.label}</h3>
                    <button style={{background:"none",border:`1px solid ${border}`,borderRadius:8,padding:"5px 12px",cursor:"pointer",fontSize:12,color:textSec}}>Edit</button>
                  </div>
                  <div style={{display:"flex",flexDirection:"column",gap:10}}>
                    {section.fields.map(([k,v])=><div key={k} style={{display:"flex",gap:16}}><div style={{color:textSec,fontSize:13,minWidth:120}}>{k}</div><div style={{fontSize:13,fontWeight:500}}>{v||"—"}</div></div>)}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </div>

      {/* Apply Modal */}
      {applyJob&&(
        <div style={{position:"fixed",inset:0,background:"rgba(10,22,40,0.75)",zIndex:2500,display:"flex",alignItems:"center",justifyContent:"center",padding:16}}>
          <div style={{background:"#fff",borderRadius:20,width:"100%",maxWidth:440,boxShadow:"0 24px 80px rgba(0,0,0,0.25)"}}>
            <div style={{background:`linear-gradient(135deg,${C.green},${C.greenDark})`,padding:"18px 20px",borderRadius:"20px 20px 0 0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <div><div style={{color:"rgba(255,255,255,0.7)",fontSize:12}}>Applying to</div><div style={{color:"#fff",fontWeight:800,fontSize:16}}>{applyJob.title}</div><div style={{color:"rgba(255,255,255,0.7)",fontSize:13}}>{applyJob.company}</div></div>
              <button onClick={()=>setApplyJob(null)} style={{background:"rgba(255,255,255,0.2)",border:"none",color:"#fff",width:32,height:32,borderRadius:8,cursor:"pointer",fontSize:16}}>✕</button>
            </div>
            <div style={{padding:24,display:"flex",flexDirection:"column",gap:14}}>
              <div>
                <label style={{fontSize:13,fontWeight:600,color:C.navy,marginBottom:8,display:"block"}}>Cover note (optional)</label>
                <textarea value={applyNote} onChange={e=>setApplyNote(e.target.value)} placeholder="Briefly explain why you're a great fit…" style={{width:"100%",padding:"10px 14px",borderRadius:10,border:"1.5px solid #E8EDF5",fontSize:13,outline:"none",boxSizing:"border-box",fontFamily:"inherit",minHeight:100,resize:"vertical"}}/>
              </div>
              <div style={{display:"flex",gap:10}}>
                <button onClick={()=>setApplyJob(null)} style={{flex:1,background:"none",border:"1.5px solid #E5E7EB",borderRadius:12,padding:12,cursor:"pointer",fontWeight:600,fontSize:14,color:C.navy}}>Cancel</button>
                <button onClick={handleApply} disabled={applyLoading} style={{flex:2,background:`linear-gradient(135deg,${C.green},${C.greenDark})`,color:"#fff",border:"none",borderRadius:12,padding:12,cursor:applyLoading?"wait":"pointer",fontWeight:700,fontSize:15,display:"flex",alignItems:"center",justifyContent:"center",gap:8}}>
                  {applyLoading&&<Spinner size={14} color="#fff"/>}{applyLoading?"Submitting…":"Submit Application"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showAIChat&&<AIChat onClose={()=>setShowAIChat(false)} profile={profile}/>}
      {payPlan&&<PaymentModal plan={payPlan} user={user} onClose={()=>setPayPlan(null)} onSuccess={rec=>{setTransactions(t=>[rec,...t]);setPayPlan(null);setActiveNav("payments");}}/>}
      {showAuth&&<AuthModal mode={showAuth} onClose={()=>setShowAuth(null)} auth={auth}/>}

      <style>{`@keyframes bounce{0%,60%,100%{transform:translateY(0)}30%{transform:translateY(-6px)}}@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
