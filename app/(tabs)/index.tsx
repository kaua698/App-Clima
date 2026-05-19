import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function HomeScreen() {
  const [cidade, setCidade] = useState("");
  const [clima, setClima] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const API_KEY = "4cc36f9b1140a3c9ae5338d7a485925f";

  async function buscarClima() {
    if (!cidade) {
      alert("Digite uma cidade");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `https://api.openweathermap.org/data/2.5/forecast?q=${cidade},BR&appid=${API_KEY}&units=metric&lang=pt_br`,
      );

      const data = await response.json();

      if (data.cod === "200") {
        setClima(data.list.slice(0, 7));
      } else {
        alert("Cidade não encontrada");
      }
    } catch (error) {
      console.log(error);
      alert("Erro ao buscar clima");
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.titulo}>☁️ Weather App</Text>

      <Text style={styles.subtitulo}>
        Consulte a previsão do tempo da sua cidade
      </Text>

      <View style={styles.searchContainer}>
        <TextInput
          style={styles.input}
          placeholder="Digite uma cidade..."
          placeholderTextColor="#666"
          value={cidade}
          onChangeText={setCidade}
        />

        <TouchableOpacity style={styles.botao} onPress={buscarClima}>
          <Text style={styles.botaoTexto}>Buscar</Text>
        </TouchableOpacity>
      </View>

      {loading && <ActivityIndicator size="large" style={{ marginTop: 30 }} />}

      {clima.map((item, index) => (
        <View key={index} style={styles.card}>
          <Text style={styles.data}>{item.dt_txt}</Text>

          <Image
            source={{
              uri: `https://openweathermap.org/img/wn/${item.weather[0].icon}@2x.png`,
            }}
            style={styles.imagem}
          />

          <Text style={styles.temp}>{Math.round(item.main.temp)}°C</Text>

          <Text style={styles.desc}>{item.weather[0].description}</Text>

          <View style={styles.infoContainer}>
            <Text style={styles.info}>💧 Umidade: {item.main.humidity}%</Text>

            <Text style={styles.info}>🌬 Vento: {item.wind.speed} km/h</Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0F172A",
    padding: 20,
  },

  titulo: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginTop: 60,
  },

  subtitulo: {
    color: "#CBD5E1",
    textAlign: "center",
    marginTop: 10,
    marginBottom: 30,
    fontSize: 16,
  },

  searchContainer: {
    marginBottom: 20,
  },

  input: {
    backgroundColor: "#1E293B",
    color: "#fff",
    padding: 16,
    borderRadius: 16,
    fontSize: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#334155",
  },

  botao: {
    backgroundColor: "#3B82F6",
    padding: 16,
    borderRadius: 16,
    alignItems: "center",
    shadowColor: "#3B82F6",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 5,
  },

  botaoTexto: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },

  card: {
    backgroundColor: "#1E293B",
    borderRadius: 24,
    padding: 25,
    marginBottom: 20,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#334155",
  },

  data: {
    color: "#CBD5E1",
    marginBottom: 10,
    fontSize: 14,
  },

  imagem: {
    width: 120,
    height: 120,
  },

  temp: {
    fontSize: 42,
    fontWeight: "bold",
    color: "#fff",
  },

  desc: {
    fontSize: 18,
    color: "#E2E8F0",
    textTransform: "capitalize",
    marginBottom: 20,
  },

  infoContainer: {
    width: "100%",
    marginTop: 10,
  },

  info: {
    color: "#CBD5E1",
    fontSize: 15,
    marginTop: 8,
    textAlign: "center",
  },
});
