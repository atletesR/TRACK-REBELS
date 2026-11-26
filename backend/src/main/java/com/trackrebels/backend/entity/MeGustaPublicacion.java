package com.trackrebels.backend.entity;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

@Entity
@Table(name = "me_gusta_publicacion", uniqueConstraints = {
        @UniqueConstraint(name = "uk_me_gusta_publicacion_usuario", columnNames = { "publicacion_id", "user_id" })
})
public class MeGustaPublicacion extends EntidadBase {

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "publicacion_id", nullable = false)
    private Publicacion publication;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    public Publicacion getPublication() { return publication; }
    public void setPublication(Publicacion publication) { this.publication = publication; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
}
