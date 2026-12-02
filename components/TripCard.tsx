import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import type { Trip } from '@/lib/trips';

export function TripCard({ trip }: { trip: Trip }) {
  return <Pressable style={s.card} onPress={() => router.push({ pathname: '/trip/[id]', params: { id: trip.id } })}>
    {trip.cover_image_url ? <Image source={{uri:trip.cover_image_url}} style={s.image}/> : <View style={[s.image,s.placeholder]}><Text style={s.brand}>NOMADLLER'S TRIBE</Text></View>}
    <View style={s.body}>
      <Text style={s.category}>{trip.category.toUpperCase()} · {trip.difficulty}</Text>
      <Text style={s.title}>{trip.title}</Text>
      <Text style={s.meta}>{trip.destination} · {trip.duration_label}</Text>
      <View style={s.row}><Text style={s.price}>{trip.starting_price_inr!=null?'₹'+trip.starting_price_inr.toLocaleString('en-IN'):'Ask for price'} <Text style={s.person}>/ person</Text></Text><Text style={s.cta}>Explore →</Text></View>
    </View>
  </Pressable>;
}
const s=StyleSheet.create({card:{backgroundColor:'#fff',borderRadius:18,overflow:'hidden',marginBottom:16,borderWidth:1,borderColor:'#E3E8E1'},image:{width:'100%',height:174,backgroundColor:'#DCE6DC'},placeholder:{alignItems:'center',justifyContent:'center'},brand:{color:'#143B2B',fontWeight:'900',letterSpacing:2},body:{padding:15},category:{color:'#285B43',fontSize:10,fontWeight:'800',letterSpacing:1},title:{color:'#18231C',fontSize:18,fontWeight:'800',marginTop:7},meta:{color:'#68756D',marginTop:6,fontSize:12},row:{marginTop:14,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},price:{color:'#18231C',fontWeight:'800',fontSize:17},person:{color:'#68756D',fontSize:11,fontWeight:'400'},cta:{color:'#143B2B',fontWeight:'800'}});
