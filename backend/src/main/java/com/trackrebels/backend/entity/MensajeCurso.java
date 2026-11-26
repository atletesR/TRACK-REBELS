package com.trackrebels.backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "mensajes_curso")
public class MensajeCurso extends EntidadBase {

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "inscripcion_id", nullable = false)
    private InscripcionCurso enrollment;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @Column(length = 4000)
    private String text;

    private String attachmentName;
    private String attachmentType;
    private String attachmentPath;

    @Column(nullable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    public InscripcionCurso getEnrollment() { return enrollment; }
    public void setEnrollment(InscripcionCurso enrollment) { this.enrollment = enrollment; }
    public User getSender() { return sender; }
    public void setSender(User sender) { this.sender = sender; }
    public String getText() { return text; }
    public void setText(String text) { this.text = text; }
    public String getAttachmentName() { return attachmentName; }
    public void setAttachmentName(String attachmentName) { this.attachmentName = attachmentName; }
    public String getAttachmentType() { return attachmentType; }
    public void setAttachmentType(String attachmentType) { this.attachmentType = attachmentType; }
    public String getAttachmentPath() { return attachmentPath; }
    public void setAttachmentPath(String attachmentPath) { this.attachmentPath = attachmentPath; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}
