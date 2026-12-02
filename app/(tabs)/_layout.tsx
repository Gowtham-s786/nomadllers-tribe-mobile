import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
export default function TabLayout() {
 return <Tabs screenOptions={{headerShown:false,tabBarActiveTintColor:'#143B2B',tabBarInactiveTintColor:'#87918A',tabBarStyle:{backgroundColor:'#fff',borderTopColor:'#E7EAE4',height:62,paddingBottom:8,paddingTop:6},tabBarLabelStyle:{fontSize:11,fontWeight:'600'}}}>
  <Tabs.Screen name="index" options={{title:'Explore',tabBarIcon:({color,size})=><Ionicons name="compass-outline" color={color} size={size}/>}}/>
  <Tabs.Screen name="bookings" options={{title:'My trips',tabBarIcon:({color,size})=><Ionicons name="ticket-outline" color={color} size={size}/>}}/>
  <Tabs.Screen name="account" options={{title:'Account',tabBarIcon:({color,size})=><Ionicons name="person-circle-outline" color={color} size={size}/>}}/>
 </Tabs>;
}