import {Image, StyleSheet, View} from 'react-native';
import {router} from 'expo-router';
import {Screen, Card, Button} from '../../ui';
import {useStore} from '../../store';

export default function Home() {
  const {pendingContactCount, refreshReports} = useStore();

  return (
    <Screen
      title="Homeward Paws"
      titleContent={<Image source={require('../../../assets/logo-horizontal.png')} style={styles.logo} resizeMode="contain" accessible accessibilityLabel="Homeward Paws" />}
      contentStyle={styles.content}
      onRefresh={refreshReports}
    >
      <View style={styles.main}>
        <View style={styles.hero}>
          <Image
            source={require('../../../assets/lets-bring-them-home-card.png')}
            style={styles.heroImage}
            resizeMode="contain"
            accessible
            accessibilityLabel="Let's bring them home"
          />
        </View>
        <Card>
          <Button title="Report my pet missing" icon="alert-circle" onPress={() => router.push('/report-missing')} />
          <Button title="Browse missing pets" icon="magnify" kind="secondary" onPress={() => router.push('/browse')} />
          <Button title="Emergency Rescue" icon="alarm-light-outline" kind="danger" onPress={() => router.push('/emergency-rescue')} />
        </Card>
        {pendingContactCount > 0 && (
          <Button
            title={`Review contact requests (${pendingContactCount})`}
            icon="message-alert"
            kind="secondary"
            onPress={() => router.push('/my-reports')}
          />
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {flexGrow: 1, paddingBottom: 20, gap: 12},
  logo: {width: 168, maxWidth: '100%', height: 48, flexShrink: 1},
  main: {flexGrow: 1, gap: 12},
  hero: {flexGrow: 1, minHeight: 88},
  heroImage: {position: 'absolute', top: 0, left: 0, width: '100%', height: '100%'},
});
