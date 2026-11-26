package com.trackrebels.backend.config;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.List;

import com.nimbusds.jose.JWSAlgorithm;
import com.nimbusds.jose.JWSHeader;
import com.nimbusds.jose.JWSSigner;
import com.nimbusds.jose.JOSEException;
import com.nimbusds.jose.crypto.ECDSASigner;
import com.nimbusds.jose.crypto.RSASSASigner;
import com.nimbusds.jose.jwk.Curve;
import com.nimbusds.jose.jwk.ECKey;
import com.nimbusds.jose.jwk.JWK;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.gen.ECKeyGenerator;
import com.nimbusds.jose.jwk.gen.RSAKeyGenerator;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.JwtDecoder;

class SecurityConfigTest {
    private static final String ISSUER = "https://auth.example.test/auth/v1";
    private HttpServer jwksServer;
    private ECKey ecSigningKey;
    private RSAKey rsaSigningKey;
    private JwtDecoder decoder;

    @BeforeEach
    void setUp() throws Exception {
        ecSigningKey = new ECKeyGenerator(Curve.P_256).keyID("ec-test-key").generate();
        rsaSigningKey = new RSAKeyGenerator(2048).keyID("rsa-test-key").generate();
        String jwks = new JWKSet(List.of(ecSigningKey.toPublicJWK(), rsaSigningKey.toPublicJWK())).toString();
        jwksServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        jwksServer.createContext("/jwks", exchange -> {
            byte[] body = jwks.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        jwksServer.start();

        String jwksUri = "http://127.0.0.1:" + jwksServer.getAddress().getPort() + "/jwks";
        decoder = new SecurityConfig().localJwtDecoder(ISSUER, jwksUri);
    }

    @AfterEach
    void tearDown() {
        jwksServer.stop(0);
    }

    @Test
    void decodesSupabaseEs256AccessTokens() throws Exception {
        assertDoesNotThrow(() -> decoder.decode(signedToken(ecSigningKey, JWSAlgorithm.ES256)));
    }

    @Test
    void continuesDecodingRs256AccessTokens() throws Exception {
        assertDoesNotThrow(() -> decoder.decode(signedToken(rsaSigningKey, JWSAlgorithm.RS256)));
    }

    private static String signedToken(JWK signingKey, JWSAlgorithm algorithm) throws JOSEException {
        JWTClaimsSet claims = new JWTClaimsSet.Builder()
                .issuer(ISSUER)
                .subject("d87a029b-1556-4f5b-ad0d-cb7128182450")
                .audience("authenticated")
                .issueTime(new Date())
                .expirationTime(Date.from(Instant.now().plusSeconds(120)))
                .build();
        SignedJWT jwt = new SignedJWT(
                new JWSHeader.Builder(algorithm).keyID(signingKey.getKeyID()).build(),
                claims);
        JWSSigner signer = signingKey instanceof ECKey ecKey
                ? new ECDSASigner(ecKey)
                : new RSASSASigner((RSAKey) signingKey);
        jwt.sign(signer);
        return jwt.serialize();
    }
}
