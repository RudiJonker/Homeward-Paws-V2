import {useEffect, useState} from 'react';
import {ActivityIndicator, Alert, Text, View} from 'react-native';
import {Asset} from 'expo-asset';
import {File} from 'expo-file-system';
import * as Linking from 'expo-linking';
import {WebView} from 'react-native-webview';
import {colors} from '../theme';


const localPage = /^about:blank(?:#.*)?$/;
const externalLink = /^https?:\/\//i;

const phoneLink = /^tel:\+?\d+$/i;

async function openExternalLink(url, allowPhoneLinks) {
  if (!externalLink.test(url) && !(allowPhoneLinks && phoneLink.test(url))) return;
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert('Could not open the link', 'Please try again.');
  }
}

export default function BundledHtml({assetModule, label, allowPhoneLinks = false}) {
  const [source, setSource] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function loadPage() {
      try {
        const [asset] = await Asset.loadAsync(assetModule);
        const html = await new File(asset.localUri).text();
        if (mounted) setSource({html, baseUrl: 'about:blank'});
      } catch {
        if (mounted) setFailed(true);
      }
    }

    loadPage();
    return () => { mounted = false; };
  }, [assetModule]);

  return (
    <View style={{flex: 1, backgroundColor: colors.background}}>

      {failed ? (
        <Text style={{padding: 20, color: colors.text}}>Could not open {label}.</Text>
      ) : source ? (
        <WebView
          source={source}
          originWhitelist={['*']}
          allowFileAccess={false}
          onShouldStartLoadWithRequest={({url}) => {
            if (localPage.test(url)) return true;
            openExternalLink(url, allowPhoneLinks);
            return false;
          }}
          onOpenWindow={({nativeEvent}) => openExternalLink(nativeEvent.targetUrl, allowPhoneLinks)}
          onError={() => setFailed(true)}
        />
      ) : (
        <ActivityIndicator accessibilityLabel={`Loading ${label}`} color={colors.primary} style={{marginTop: 20}} />
      )}
    </View>
  );
}
