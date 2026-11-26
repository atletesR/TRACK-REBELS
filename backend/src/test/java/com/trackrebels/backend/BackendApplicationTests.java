package com.trackrebels.backend;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpStatus;
import org.springframework.boot.test.context.SpringBootTest;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class BackendApplicationTests {

	private final HttpClient clienteHttp = HttpClient.newBuilder()
			.build();

	@LocalServerPort
	private int puerto;

	private String urlEventos;

	@BeforeEach
	void prepararUrl() {
		urlEventos = "http://localhost:" + puerto + "/api/eventos";
	}

	@Test
	void contextLoads() {
	}

	@Test
	void reportsHealthyForRenderHealthCheck() throws Exception {
		HttpResponse<String> respuesta = clienteHttp.send(
				HttpRequest.newBuilder(URI.create("http://localhost:" + puerto + "/health")).GET().build(),
				HttpResponse.BodyHandlers.ofString());

		assertThat(respuesta.statusCode()).isEqualTo(HttpStatus.OK.value());
		assertThat(respuesta.body()).contains("\"status\":\"ok\"");
	}

	@Test
	void permiteConsultarEventosSinAutenticacion() throws Exception {
		HttpResponse<String> respuestaConsulta = clienteHttp.send(
				HttpRequest.newBuilder(URI.create(urlEventos)).GET().build(),
				HttpResponse.BodyHandlers.ofString());

		assertThat(respuestaConsulta.statusCode()).isEqualTo(HttpStatus.OK.value());
	}

	@Test
	void rechazaCambiosDeEventosSinAutenticacion() throws Exception {
		HttpResponse<String> respuesta = clienteHttp.send(
				HttpRequest.newBuilder(URI.create(urlEventos))
						.header("Content-Type", "application/json")
						.POST(HttpRequest.BodyPublishers.ofString("{\"title\":\"Evento\"}"))
						.build(),
				HttpResponse.BodyHandlers.ofString());
		assertThat(respuesta.statusCode()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
	}

	@Test
	void protegeLasInscripcionesConAutenticacion() throws Exception {
		HttpResponse<String> catalogo = clienteHttp.send(
				HttpRequest.newBuilder(URI.create("http://localhost:" + puerto + "/api/courses")).GET().build(),
				HttpResponse.BodyHandlers.ofString());
		assertThat(catalogo.statusCode()).isEqualTo(HttpStatus.OK.value());
		assertThat(catalogo.body()).contains("valeria-biomecanica");

		HttpResponse<String> sinSesion = clienteHttp.send(
				HttpRequest.newBuilder(URI.create("http://localhost:" + puerto + "/api/courses/mine")).GET().build(),
				HttpResponse.BodyHandlers.ofString());
		assertThat(sinSesion.statusCode()).isEqualTo(HttpStatus.UNAUTHORIZED.value());
	}
}
