"use client";
import {useLaunchStatus} from "@/lib/prelaunch";
import {PrelaunchSignupForm} from "./PrelaunchSignup";
import styles from "./Prelaunch.module.css";
export function PrelaunchAuthBoundary({mode,children}:{mode:"login"|"register";children:React.ReactNode}){
  const {state,error}=useLaunchStatus();
  if(error)return <main className={styles.page} id="main-content" tabIndex={-1}><div className={styles.content}><p role="alert">Non riusciamo a verificare l’apertura della community. Riprova tra poco.</p><button className="button secondary" onClick={()=>window.location.reload()}>Riprova</button></div></main>;
  if(!state)return <main className={`${styles.page} ${styles.pending}`} id="main-content" tabIndex={-1}><div className={styles.content}><p role="status">Un momento…</p></div></main>;
  if(state.phase==='prelaunch' && mode==='register')return <PrelaunchSignupForm state={state} error={false}/>;
  return <>{children}</>;
}
