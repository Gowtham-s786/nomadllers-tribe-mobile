import { useEffect,useState } from 'react';
import { ActivityIndicator,Pressable,ScrollView,StyleSheet,Text,TextInput,View } from 'react-native';
import { Link,useLocalSearchParams } from 'expo-router';
import RazorpayCheckout from 'react-native-razorpay';
import { supabase } from '@/lib/supabase';

type Pickup={id:string;name:string;pickup_time:string|null};
export default function BookingScreen(){
 const {departureId}=useLocalSearchParams<{departureId:string}>();
 const [departure,setDeparture]=useState<any>(null),[pickups,setPickups]=useState<Pickup[]>([]);
 const [user,setUser]=useState<any>(null),[name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState('');
 const [pickup,setPickup]=useState(''),[travellers,setTravellers]=useState('1'),[coupon,setCoupon]=useState('');
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[confirmation,setConfirmation]=useState('');
 useEffect(()=>{
  if(!supabase||!departureId){setError('Booking configuration is unavailable.');setLoading(false);return;}
  (async()=>{
   const {data:{session}}=await supabase.auth.getSession();setUser(session?.user??null);setEmail(session?.user?.email??'');
   const {data:d,error:de}=await supabase.from('departures').select('id,starts_on,ends_on,price_inr,trips(title,destination)').eq('id',departureId).eq('is_active',true).maybeSingle();
   if(de)throw de;if(!d)throw new Error('This departure is no longer available. Please return to the experience page.');
   setDeparture(d);
   const {data:p,error:pe}=await supabase.from('pickup_points').select('id,name,pickup_time').eq('departure_id',departureId).order('sort_order');
   if(pe)throw pe;setPickups((p??[]) as Pickup[]);if(p?.length)setPickup(p[0].name);
  })().catch(e=>setError(e instanceof Error?e.message:'Could not load booking details')).finally(()=>setLoading(false));
 },[departureId]);
 async function pay(){
  if(!supabase)return;
  if(!user){setError('Please sign in from the Account tab before booking.');return;}
  if(!name.trim()||!email.includes('@')||phone.replace(/\D/g,'').length<10||!pickup||!Number.isInteger(Number(travellers))||Number(travellers)<1||Number(travellers)>12){setError('Check your name, email, phone, pickup point and traveller count (1–12).');return;}
  setBusy(true);setError('');
  try{
   const {data:orderData,error:orderError}=await supabase.functions.invoke('create-razorpay-order',{body:{departureId,travellers:Number(travellers),pickupPoint:pickup,customerName:name.trim(),customerEmail:email.trim(),customerPhone:phone.trim(),couponCode:coupon.trim()||null}});
   if(orderError||orderData?.error)throw new Error(orderData?.error||orderError?.message||'Could not create payment order.');
   const payment=await RazorpayCheckout.open({key:orderData.keyId,amount:String(orderData.amount),currency:orderData.currency,order_id:orderData.orderId,name:"Nomadller's Tribe",description:departure.trips?.title??'Outdoor experience',prefill:{name:orderData.customer.name,email:orderData.customer.email,contact:orderData.customer.contact},theme:{color:'#143B2B'}});
   const {data:verified,error:verifyError}=await supabase.functions.invoke('verify-razorpay-payment',{body:{bookingId:orderData.bookingId,orderId:payment.razorpay_order_id,paymentId:payment.razorpay_payment_id,signature:payment.razorpay_signature}});
   if(verifyError||verified?.error||!verified?.success)throw new Error('Payment may have succeeded, but confirmation is pending. Do not pay again. Contact support with booking reference '+orderData.bookingReference+'.');
   setConfirmation(verified.reference||orderData.bookingReference);
  }catch(e){setError(e instanceof Error?e.message:'Payment was not completed.');}
  finally{setBusy(false);}
 }
 if(loading)return <View style={s.center}><ActivityIndicator color="#143B2B"/></View>;
 if(confirmation)return <View style={s.center}><Text style={s.successTitle}>You're in the tribe!</Text><Text style={s.successText}>Payment verified and booking confirmed.</Text><Text style={s.reference}>{confirmation}</Text><Text style={s.successText}>Keep this booking reference for your trip.</Text></View>;
 if(!departure)return <View style={s.center}><Text style={s.error}>{error}</Text></View>;
 return <ScrollView style={s.screen} contentContainerStyle={s.content}>
  <Text style={s.kicker}>SECURE CHECKOUT</Text><Text style={s.title}>{departure.trips?.title??'Your experience'}</Text>
  <Text style={s.meta}>{new Date(departure.starts_on+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})} · ₹{departure.price_inr.toLocaleString('en-IN')} per person</Text>
  {!user&&<View style={s.notice}><Text style={s.noticeText}>Sign in before continuing. <Link href="/(tabs)/account" style={s.link}>Open Account</Link></Text></View>}
  <Text style={s.section}>Traveller details</Text>
  <TextInput style={s.input} placeholder="Full name" value={name} onChangeText={setName}/>
  <TextInput style={s.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none"/>
  <TextInput style={s.input} placeholder="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad"/>
  <Text style={s.section}>Travellers (1–12)</Text><TextInput style={s.input} value={travellers} onChangeText={setTravellers} keyboardType="number-pad"/>
  <Text style={s.section}>Pickup point</Text>
  {pickups.map(p=><Pressable key={p.id} onPress={()=>setPickup(p.name)} style={[s.pickup,pickup===p.name&&s.selected]}><Text style={[s.pickupText,pickup===p.name&&s.selectedText]}>{p.name}{p.pickup_time?' · '+p.pickup_time.slice(0,5):''}</Text></Pressable>)}
  {!pickups.length&&<Text style={s.error}>No pickup points are configured for this departure. Booking is unavailable.</Text>}
  <Text style={s.section}>Coupon (optional)</Text><TextInput style={s.input} placeholder="Enter coupon code" value={coupon} onChangeText={setCoupon} autoCapitalize="characters"/>
  <View style={s.total}><Text style={s.totalLabel}>Estimated subtotal</Text><Text style={s.totalValue}>₹{(departure.price_inr*Number(travellers||0)).toLocaleString('en-IN')}</Text></View>
  {!!error&&<Text style={s.error}>{error}</Text>}
  <Pressable style={[s.button,(busy||!user||!pickups.length)&&s.disabled]} onPress={pay} disabled={busy||!user||!pickups.length}>{busy?<ActivityIndicator color="#fff"/>:<Text style={s.buttonText}>Continue to Razorpay</Text>}</Pressable>
  <Text style={s.footnote}>Final price and coupon eligibility are calculated by the server. Your seat hold expires after 10 minutes if payment is not completed.</Text>
 </ScrollView>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#F6F7F2'},content:{padding:22},center:{flex:1,backgroundColor:'#F6F7F2',alignItems:'center',justifyContent:'center',padding:24},kicker:{fontSize:11,fontWeight:'900',letterSpacing:2,color:'#285B43'},title:{fontSize:25,fontWeight:'900',color:'#143B2B',marginTop:9},meta:{color:'#68756D',marginTop:7},section:{fontSize:16,fontWeight:'800',color:'#18231C',marginTop:22,marginBottom:10},input:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E3E8E1',borderRadius:11,padding:14,marginBottom:10,color:'#18231C'},pickup:{backgroundColor:'#fff',borderWidth:1,borderColor:'#E3E8E1',borderRadius:10,padding:13,marginBottom:8},selected:{borderColor:'#143B2B',backgroundColor:'#E8EEE5'},pickupText:{color:'#18231C'},selectedText:{color:'#143B2B',fontWeight:'800'},total:{flexDirection:'row',justifyContent:'space-between',paddingVertical:16,borderTopWidth:1,borderBottomWidth:1,borderColor:'#E3E8E1',marginTop:20},totalLabel:{color:'#68756D',fontWeight:'700'},totalValue:{color:'#143B2B',fontWeight:'900',fontSize:18},button:{backgroundColor:'#143B2B',padding:16,borderRadius:12,alignItems:'center',marginTop:18},disabled:{opacity:.45},buttonText:{color:'#fff',fontWeight:'900'},footnote:{fontSize:11,color:'#68756D',lineHeight:17,marginTop:13},error:{color:'#A13A32',marginTop:12,lineHeight:19},notice:{backgroundColor:'#E8EEE5',padding:12,borderRadius:10,marginTop:18},noticeText:{color:'#285B43',lineHeight:20},link:{fontWeight:'900',textDecorationLine:'underline'},successTitle:{fontSize:26,fontWeight:'900',color:'#143B2B'},successText:{color:'#68756D',marginTop:12,textAlign:'center',lineHeight:22},reference:{fontSize:19,fontWeight:'900',color:'#18231C',marginTop:20}});
