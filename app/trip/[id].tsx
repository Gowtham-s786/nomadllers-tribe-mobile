import { useEffect,useState } from 'react';
import { ActivityIndicator,Linking,Pressable,ScrollView,StyleSheet,Text,View } from 'react-native';
import { router,useLocalSearchParams } from 'expo-router';
import { getTrip } from '@/lib/trips';
import { supabase } from '@/lib/supabase';

type Departure={id:string;starts_on:string;ends_on:string;price_inr:number;seats_available:number};
export default function TripDetailScreen(){
 const {id}=useLocalSearchParams<{id:string}>();
 const [trip,setTrip]=useState<any>(null),[departures,setDepartures]=useState<Departure[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{
  if(!id)return;
  (async()=>{try{
   const item=await getTrip(id);setTrip(item);
   if(item&&supabase){const {data,error}=await supabase.rpc('get_departure_availability',{p_trip_slug:item.slug});if(error)throw error;setDepartures((data??[]) as Departure[]);}
  }catch(e){setError(e instanceof Error?e.message:'Could not load experience details.')}finally{setLoading(false)}})();
 },[id]);
 if(loading)return <View style={s.center}><ActivityIndicator color="#143B2B"/></View>;
 if(!trip)return <View style={s.center}><Text>{error||'Experience not found.'}</Text></View>;
 const whatsapp='https://wa.me/918553287157?text='+encodeURIComponent('Hi Nomadller’s Tribe, I am interested in '+trip.title+'. Please share upcoming departure dates and booking details.');
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
  <Text style={s.category}>{trip.category?.toUpperCase()} · {trip.difficulty}</Text>
  <Text style={s.title}>{trip.title}</Text><Text style={s.meta}>{trip.destination} · {trip.duration_label}</Text>
  <Text style={s.price}>{trip.starting_price_inr!=null?'From ₹'+trip.starting_price_inr.toLocaleString('en-IN')+' per person':'Contact us for pricing'}</Text>
  <Text style={s.description}>{trip.detailed_description||trip.short_description}</Text>
  {!!trip.highlights?.length&&<><Text style={s.section}>Highlights</Text>{trip.highlights.map((x:string,i:number)=><Text key={i} style={s.bullet}>• {x}</Text>)}</>}
  {!!trip.inclusions?.length&&<><Text style={s.section}>Included</Text>{trip.inclusions.map((x:string,i:number)=><Text key={i} style={s.bullet}>• {x}</Text>)}</>}
  <Text style={s.section}>Upcoming departures</Text>
  {departures.length?departures.map(d=><View key={d.id} style={s.departure}><Text style={s.date}>{new Date(d.starts_on+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}</Text><Text style={s.meta}>₹{d.price_inr.toLocaleString('en-IN')} · {d.seats_available} seats available</Text><Pressable style={s.bookNow} onPress={()=>router.push({pathname:'/book/[departureId]',params:{departureId:d.id}})}><Text style={s.bookNowText}>Select departure and book</Text></Pressable></View>):<Text style={s.notice}>No bookable departures are currently published for this experience. Contact the team to confirm the next date.</Text>}
  <Pressable style={s.button} onPress={()=>Linking.openURL(whatsapp)}><Text style={s.buttonText}>Ask about this experience on WhatsApp</Text></Pressable>
  <Text style={s.disclaimer}>Checkout requires sign-in and a valid departure. Payments are confirmed only after server-side Razorpay verification.</Text>
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#F6F7F2'},content:{padding:22},center:{flex:1,alignItems:'center',justifyContent:'center'},category:{color:'#285B43',fontSize:11,fontWeight:'800',letterSpacing:1},title:{fontSize:29,fontWeight:'900',color:'#18231C',marginTop:10},meta:{color:'#68756D',marginTop:8},price:{fontSize:20,fontWeight:'900',color:'#143B2B',marginTop:20},description:{fontSize:15,lineHeight:24,color:'#18231C',marginTop:22},section:{fontSize:20,fontWeight:'800',marginTop:24,color:'#18231C',marginBottom:8},bullet:{fontSize:14,color:'#18231C',marginTop:9,lineHeight:21},departure:{backgroundColor:'#fff',padding:14,borderRadius:12,borderWidth:1,borderColor:'#E3E8E1',marginTop:8},date:{fontWeight:'800',fontSize:15,color:'#143B2B'},bookNow:{backgroundColor:'#143B2B',padding:11,borderRadius:9,alignItems:'center',marginTop:12},bookNowText:{color:'#fff',fontWeight:'800'},notice:{backgroundColor:'#E8EEE5',padding:14,borderRadius:12,color:'#285B43',fontSize:13,lineHeight:20},button:{backgroundColor:'#143B2B',padding:15,borderRadius:12,alignItems:'center',marginTop:18},buttonText:{color:'#fff',fontWeight:'800',textAlign:'center'},disclaimer:{fontSize:11,color:'#68756D',lineHeight:17,marginTop:14}});
