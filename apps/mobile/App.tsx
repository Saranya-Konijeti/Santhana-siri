import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Santhana Lakshmi</Text>
      <Text style={styles.subtitle}>
        Digital Counselling and Couple Care Management
      </Text>
      <Text style={styles.telugu}>
        డిజిటల్ కౌన్సెలింగ్ మరియు దంపతుల సంరక్షణ నిర్వహణ
      </Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '600',
  },
  subtitle: {
    marginTop: 8,
    color: '#475569',
  },
  telugu: {
    marginTop: 8,
    color: '#475569',
  },
});
