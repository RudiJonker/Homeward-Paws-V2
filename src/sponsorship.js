import {Alert} from 'react-native';
import * as Linking from 'expo-linking';

export const sponsorshipUrl='https://homewardpaws.org.za/sponsor.html';

export async function openWebsite(url){
  try{
    await Linking.openURL(url);
  }catch{
    Alert.alert('Could not open website','Please try again.');
  }
}
