import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { TripCard } from '@/components/TripCard';
import { getPublishedTrips, Trip } from '@/lib/trips';

export default function ExploreScreen() {
 const [trips,setTrips]=useState<Trip[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const load=useCallback(async()=>{setError('');try{setTrips(await getPublishedTrips())}catch(e){setError(e instanceof Error?e.message:'Could not load experiences')}finally{setLoading(false)}},[]);
 useEffect(()=>{load()},[load]);
 return <FlatList style={s.screen} contentContainerStyle={s.content} data={trips} keyExtractor={x=>x.id}
  renderItem={({item})=><TripCard trip={item}/>}
  refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor="#143B2B"/>}
  ListHeaderComponent={<View><Text style={s.brand}>NOMADLLER'S TRIBE</Text><Text style={s.kicker}>EXPLORE · CONNECT · BELONG</Text><Text style={s.hero}>More than a trip.{'\n'}A shared story.</Text><Text style={s.sub}>Guided treks and small-group escapes from Bengaluru. Find your people, then find your next adventure.</Text><View style={s.pills}><Text style={s.pill}>25+ experiences run</Text><Text style={s.pill}>500+ tribe members</Text></View><Text style={s.section}>Find your next experience</Text></View>}
  ListEmptyComponent={<View style={s.empty}>{loading?<ActivityIndicator color="#143B2B"/>:<Text style={s.emptyText}>{error||'No published experiences found. Check the Supabase connection and RLS.'}</Text>}</View>}
  ListFooterComponent={<Text style={s.footer}>Small groups · Guided experiences · Bengaluru departures</Text>}/>;
}
const s=StyleSheet.create({screen:{flex:1,backgroundColor:'#F6F7F2'},content:{padding:18,paddingTop:22},brand:{color:'#143B2B',fontSize:13,fontWeight:'900',letterSpacing:2},kicker:{color:'#285B43',fontSize:10,fontWeight:'700',letterSpacing:2,marginTop:10},hero:{color:'#18231C',fontSize:34,lineHeight:39,fontWeight:'900',marginTop:15},sub:{color:'#68756D',fontSize:14,lineHeight:21,marginTop:12,maxWidth:340},pills:{flexDirection:'row',gap:10,marginTop:20},pill:{backgroundColor:'#E8EEE5',color:'#143B2B',borderRadius:20,overflow:'hidden',paddingHorizontal:12,paddingVertical:8,fontSize:11,fontWeight:'700'},section:{color:'#18231C',fontSize:22,fontWeight:'900',marginTop:28,marginBottom:15},empty:{padding:28,alignItems:'center'},emptyText:{color:'#68756D',textAlign:'center',lineHeight:21},footer:{color:'#68756D',textAlign:'center',fontSize:11,paddingVertical:22}});
