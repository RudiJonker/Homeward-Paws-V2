import {Stack} from 'expo-router';
import BundledHtml from '../components/BundledHtml';

const guide = require('../../assets/help-guide.html');

export default function HelpScreen() {
  return (
    <>
      <Stack.Screen options={{title: 'Help'}} />
      <BundledHtml assetModule={guide} label="the Help Guide" />
    </>
  );
}
