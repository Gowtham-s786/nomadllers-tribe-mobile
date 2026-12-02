import {useEffect,useState} from 'react';
import {ActivityIndicator,ScrollView,Text,View} from 'react-native';
import {useLocalSearchParams} from 'expo-router';
import {getTrip} from '@/lib/trips';
export default function TripDetailScreen(){
 const {id}=useLocalSearchParams<{id:string}>();const [trip,setTrip]=useState<any>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState('');
 useEffect(()=>{if(id)getTrip(id).then(setTrip).catch(e=>setError(e.message)).finally(()=>setLoading(false))},[id]);
 if(loading)return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><ActivityIndicator color="#143B2B"/></View>;
 if(!trip)return <View style={{flex:1,alignItems:'center',justifyContent:'center'}}><Text>{error||'Experience not found'}</Text></View>;
 return <ScrollView style={{flex:1,backgroundColor:'#F6F7F2'}} contentContainerStyle={{padding:22}}><Text style={{color:'#285B43',fontWeight:'800'}}>{trip.category?.toUpperCase()} · {trip.difficulty}</Text><Text style={{fontSize:29,fontWeight:'900',color:'#18231C',marginTop:10}}>{trip.title}</Text><Text style={{color:'#68756D',marginTop:8}}>{trip.destination} · {trip.duration_label}</Text><Text style={{fontSize:20,fontWeight:'900',color:'#143B2B',marginTop:20}}>{trip.starting_price_inr!=null?'From ₹'+trip.starting_price_inr.toLocaleString('en-IN')+' per person':'Contact us for pricing'}</Text><Text style={{fontSize:15,lineHeight:24,color:'#18231C',marginTop:22}}>{trip.detailed_description||trip.short_description}</Text><Text style={{marginTop:28,padding:14,backgroundColor:'#E8EEE5',borderRadius:12,color:'#143B2B',fontSize:12,lineHeight:19}}>Departure selection and checkout will be enabled after inventory and payment-order functions are verified.</Text></ScrollView>;
}