import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { supabase } from '@/lib/supabase';

export default function AccountScreen() {
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[fullName,setFullName]=useState('');
 const [user,setUser]=useState<any>(null),[register,setRegister]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 useEffect(()=>{
  if(!supabase)return;
  supabase.auth.getSession().then(({data})=>setUser(data.session?.user??null));
  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));
  return ()=>subscription.unsubscribe();
 },[]);
 async function submit(){
  if(!supabase){setMessage('App configuration is missing. Set the Supabase URL and publishable key.');return;}
  setBusy(true);setMessage('');
  try{
   if(register){
    const {data,error}=await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:fullName.trim()}}});
    if(error)throw error;
    setMessage(data.session?'Account created. Welcome to the tribe.':'Account created. Check your email to confirm your address.');
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
    if(error)throw error;
    setMessage('Signed in successfully.');
   }
  }catch(e){setMessage(e instanceof Error?e.message:'Authentication failed.');}
  finally{setBusy(false);}
 }
 async function signOut(){if(!supabase)return;await supabase.auth.signOut();setMessage('You have signed out.');}
 return <View style={s.screen}>
  <Text style={s.kicker}>NOMADLLER'S TRIBE</Text>
  <Text style={s.title}>{user?'Welcome to the tribe':'Your tribe account'}</Text>
  {user?<><Text style={s.sub}>{user.email}</Text><Pressable style={s.button} onPress={signOut}><Text style={s.buttonText}>Sign out</Text></Pressable></>
  :<><Text style={s.sub}>Sign in to manage your bookings and traveller details.</Text>
   {register&&<TextInput style={s.input} placeholder="Full name" value={fullName} onChangeText={setFullName} autoCapitalize="words"/>}
   <TextInput style={s.input} placeholder="Email address" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address"/>
   <TextInput style={s.input} placeholder="Password (minimum 8 characters)" value={password} onChangeText={setPassword} secureTextEntry/>
   <Pressable style={[s.button,busy&&{opacity:.6}]} onPress={submit} disabled={busy}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>{register?'Create account':'Sign in'}</Text>}</Pressable>
   <Pressable onPress={()=>{setRegister(!register);setMessage('')}}><Text style={s.switch}>{register?'Already have an account? Sign in':'New to the tribe? Create an account'}</Text></Pressable>
  </>}
  {!!message&&<Text style={s.message}>{message}</Text>}
 </View>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#F6F7F2',padding:24,justifyContent:'center'},kicker:{color:'#285B43',fontSize:11,fontWeight:'900',letterSpacing:2},title:{fontSize:28,fontWeight:'900',color:'#143B2B',marginTop:10},sub:{fontSize:14,lineHeight:22,color:'#68756D',marginTop:10,marginBottom:20},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E3E8E1',borderRadius:12,padding:14,marginBottom:12,color:'#18231C'},button:{backgroundColor:'#143B2B',padding:15,borderRadius:12,alignItems:'center',marginTop:6},buttonText:{color:'#fff',fontWeight:'800'},switch:{color:'#285B43',fontWeight:'700',textAlign:'center',marginTop:18},message:{color:'#68756D',marginTop:16,lineHeight:20}});
