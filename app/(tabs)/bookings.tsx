import { useCallback,useEffect,useState } from 'react';
import { ActivityIndicator,FlatList,RefreshControl,StyleSheet,Text,View } from 'react-native';
import { supabase } from '@/lib/supabase';

export default function BookingsScreen(){
 const [rows,setRows]=useState<any[]>([]),[loading,setLoading]=useState(true),[user,setUser]=useState<any>(null),[error,setError]=useState('');
 const load=useCallback(async()=>{
  if(!supabase){setError('Supabase configuration is missing.');setLoading(false);return;}
  const {data:{session}}=await supabase.auth.getSession();setUser(session?.user??null);
  if(!session?.user){setRows([]);setLoading(false);return;}
  const {data,error}=await supabase.from('bookings').select('id,reference,status,total_inr,created_at,departures(starts_on,ends_on,trips(title,destination))').eq('customer_id',session.user.id).order('created_at',{ascending:false});
  if(error)setError(error.message);else setRows(data??[]);
  setLoading(false);
 },[]);
 useEffect(()=>{load();if(!supabase)return;const {data:{subscription}}=supabase.auth.onAuthStateChange(()=>load());return()=>subscription.unsubscribe()},[load]);
 return <View style={s.screen}><Text style={s.title}>Your adventures</Text><Text style={s.sub}>Your confirmed and upcoming experiences.</Text>
 {loading?<ActivityIndicator color="#143B2B"/>:!user?<Text style={s.empty}>Sign in from the Account tab to see your bookings.</Text>:error?<Text style={s.empty}>{error}</Text>:<FlatList data={rows} keyExtractor={x=>x.id} refreshControl={<RefreshControl refreshing={loading} onRefresh={load}/>} ListEmptyComponent={<Text style={s.empty}>No bookings yet. Your next adventure is waiting.</Text>} renderItem={({item})=><View style={s.card}><Text style={s.ref}>{item.reference}</Text><Text style={s.trip}>{item.departures?.trips?.title??'Trip booking'}</Text><Text style={s.meta}>{item.departures?.starts_on??'Date pending'} · ₹{item.total_inr}</Text><Text style={s.status}>{item.status.toUpperCase()}</Text></View>}/>}
 </View>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#F6F7F2',padding:20,paddingTop:28},title:{fontSize:27,fontWeight:'900',color:'#143B2B'},sub:{fontSize:14,color:'#68756D',marginTop:6,marginBottom:20},empty:{color:'#68756D',textAlign:'center',marginTop:45,lineHeight:22},card:{backgroundColor:'#fff',padding:16,borderRadius:14,borderWidth:1,borderColor:'#E3E8E1',marginBottom:12},ref:{fontSize:10,color:'#285B43',fontWeight:'900'},trip:{fontSize:17,color:'#18231C',fontWeight:'800',marginTop:6},meta:{fontSize:12,color:'#68756D',marginTop:6},status:{fontSize:10,color:'#285B43',fontWeight:'900',marginTop:12}});
