import {Stack} from 'expo-router';
import {SafeAreaView} from 'react-native-safe-area-context';
import BundledHtml from '../components/BundledHtml';
import {colors} from '../theme';

const directory = require('../../assets/rescue-directory.html');

export default function EmergencyRescue() {
  return (
    <>
      <Stack.Screen options={{title: 'Emergency Rescue'}} />
      <SafeAreaView edges={['bottom']} style={{flex: 1, backgroundColor: colors.background}}>
        <BundledHtml assetModule={directory} label="the rescue directory" allowPhoneLinks />
      </SafeAreaView>
    </>
  );
}
