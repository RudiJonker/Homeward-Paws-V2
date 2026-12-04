import {Stack} from 'expo-router';
import BundledHtml from '../components/BundledHtml';

const directory = require('../../assets/rescue-directory.html');

export default function EmergencyRescue() {
  return (
    <>
      <Stack.Screen options={{title: 'Emergency Rescue'}} />
      <BundledHtml assetModule={directory} label="the rescue directory" allowPhoneLinks />
    </>
  );
}
