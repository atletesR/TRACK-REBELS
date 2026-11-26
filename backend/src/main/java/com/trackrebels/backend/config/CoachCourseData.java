package com.trackrebels.backend.config;

import java.math.BigDecimal;
import java.util.List;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;

import com.trackrebels.backend.entity.Curso;
import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.repository.CursoRepository;
import com.trackrebels.backend.repository.EntrenadorRepository;

@Configuration
public class CoachCourseData {

    @Bean
    @Order(1)
    ApplicationRunner seedCoachCourses(EntrenadorRepository coaches, CursoRepository courses) {
        return args -> {
            if (coaches.count() != 0 || courses.count() != 0) return;

            List<Entrenador> coachProfiles = List.of(
                    coach("valeria-ruiz", "Valeria Ruiz", "Especialista en Biomecánica", 4.9, 8,
                            "Optimizadora de rendimiento muscular y prevención de lesiones en atletas de alto desempeño.",
                            "https://images.unsplash.com/photo-1594381898411-846e7d193883?auto=format&fit=crop&w=600&q=80", true),
                    coach("carlos-mendoza", "Carlos Mendoza", "Rendimiento Deportivo", 4.8, 12,
                            "Entrenador nacional enfocado en periodización deportiva y acondicionamiento metabólico.",
                            "https://images.unsplash.com/photo-1567013127542-490d757e51fc?auto=format&fit=crop&w=600&q=80", true),
                    coach("sofia-l", "Sofía L.", "Nutrición Deportiva", 4.7, 5,
                            "Especialista en nutrición deportiva para deportes de resistencia e hipertrofia.",
                            "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=300&q=80", false),
                    coach("david-m", "David M.", "Movilidad y Recuperación", 4.9, 3,
                            "Fisioterapia preventiva y rutinas de rango articular aplicadas al atletismo.",
                            "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=300&q=80", false),
                    coach("elena-r", "Elena R.", "Resistencia y Fondo", 4.6, 10,
                            "Maratonista de élite y entrenadora certificada para corredores de medio fondo y fondo.",
                            "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=300&q=80", false));
            coaches.saveAll(coachProfiles);

            courses.saveAll(List.of(
                    course("valeria-biomecanica", "Técnica de carrera y biomecánica", "Mejora tu eficiencia de carrera con sesiones progresivas y análisis técnico.", "INTERMEDIO", 6, 3, "1499.00", coachProfiles.get(0)),
                    course("valeria-prevencion", "Corre sin lesiones", "Plan de fuerza y movilidad para prevenir las lesiones más frecuentes del corredor.", "TODOS LOS NIVELES", 4, 2, "999.00", coachProfiles.get(0)),
                    course("carlos-velocidad", "Velocidad en pista", "Entrenamiento de velocidad con progresiones, intervalos y control de ritmo.", "AVANZADO", 8, 4, "1899.00", coachProfiles.get(1)),
                    course("carlos-10k", "Tu primer 10K", "Un plan estructurado para completar tus primeros diez kilómetros con confianza.", "PRINCIPIANTE", 8, 3, "1299.00", coachProfiles.get(1)),
                    course("sofia-nutricion", "Nutrición para corredores", "Aprende a planificar alimentación e hidratación alrededor de tus entrenamientos.", "TODOS LOS NIVELES", 4, 1, "799.00", coachProfiles.get(2)),
                    course("david-movilidad", "Movilidad para correr mejor", "Rutinas prácticas de movilidad y recuperación para sostener tu entrenamiento.", "PRINCIPIANTE", 4, 2, "899.00", coachProfiles.get(3)),
                    course("elena-resistencia", "Resistencia para medio fondo", "Desarrolla capacidad aeróbica y ritmo para correr distancias mayores.", "INTERMEDIO", 10, 4, "1699.00", coachProfiles.get(4))));
        };
    }

    @Bean
    @Order(2)
    ApplicationRunner configureCoachAccounts(EntrenadorRepository coaches,
            @Value("${coach.accounts:}") String configuredAccounts) {
        return args -> {
            if (configuredAccounts.isBlank()) return;
            for (String entry : configuredAccounts.split(",")) {
                String[] assignment = entry.trim().split("=", 2);
                if (assignment.length != 2 || assignment[0].isBlank() || assignment[1].isBlank()) {
                    throw new IllegalArgumentException("COACH_ACCOUNT_EMAILS debe usar coach-id=correo, separados por comas");
                }
                Entrenador coach = coaches.findById(assignment[0].trim())
                        .orElseThrow(() -> new IllegalArgumentException(
                                "No existe el perfil de entrenador configurado: " + assignment[0].trim()));
                coach.setAccountEmail(assignment[1].trim().toLowerCase());
                coaches.save(coach);
            }
        };
    }

    private static Entrenador coach(String id, String name, String specialty, double rating, int experience,
            String bio, String image, boolean featured) {
        Entrenador coach = new Entrenador();
        coach.setId(id);
        coach.setName(name);
        coach.setSpecialty(specialty);
        coach.setRating(rating);
        coach.setExperienceYears(experience);
        coach.setBio(bio);
        coach.setImage(image);
        coach.setIsFeatured(featured);
        coach.setIsVerified(true);
        coach.setDisciplines(List.of("Atletismo"));
        return coach;
    }

    private static Curso course(String id, String title, String description, String level, int weeks, int sessions,
            String price, Entrenador coach) {
        Curso course = new Curso();
        course.setId(id);
        course.setTitle(title);
        course.setDescription(description);
        course.setLevel(level);
        course.setDurationWeeks(weeks);
        course.setSessionsPerWeek(sessions);
        course.setPrice(new BigDecimal(price));
        course.setImage(coach.getImage());
        course.setCoach(coach);
        return course;
    }
}
