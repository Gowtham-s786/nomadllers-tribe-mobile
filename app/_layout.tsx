import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
export default function RootLayout() {
  return <SafeAreaProvider><StatusBar style="dark"/><Stack screenOptions={{headerShown:false,contentStyle:{backgroundColor:'#F6F7F2'}}}><Stack.Screen name="(tabs)"/><Stack.Screen name="trip/[id]" options={{headerShown:true,title:'Experience',headerTintColor:'#143B2B'}}/></Stack></SafeAreaProvider>;
}