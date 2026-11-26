package com.trackrebels.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import java.time.LocalDateTime;
import jakarta.validation.constraints.PositiveOrZero;

/** Publicación de actividad compartida dentro de una comunidad. */
@Entity
@Table(name = "publicaciones")
public class Publicacion extends EntidadBase {

    @Column(nullable = false)
    private String author;

    private String avatar;
    private String community;
    @Column(name = "community_id", nullable = false)
    private String communityId;
    @Column(name = "user_id", nullable = false)
    private Long userId;
    private String timeAgo;

    @Column(length = 4000)
    private String content;

    private String image;
    private String attachmentName;
    private String attachmentType;
    private String attachmentPath;
    @PositiveOrZero
    private Integer likes = 0;
    @PositiveOrZero
    private Integer comments = 0;
    private Boolean isLiked = false;
    private LocalDateTime createdAt;

    public Publicacion() {
    }

    @PrePersist
    protected void setCreationTime() {
        createdAt = LocalDateTime.now();
        if (likes == null) likes = 0;
        if (comments == null) comments = 0;
    }

    public String getAuthor() { return author; }
    public void setAuthor(String author) { this.author = author; }
    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public String getCommunity() { return community; }
    public void setCommunity(String community) { this.community = community; }
    public String getCommunityId() { return communityId; }
    public void setCommunityId(String communityId) { this.communityId = communityId; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getTimeAgo() { return timeAgo; }
    public void setTimeAgo(String timeAgo) { this.timeAgo = timeAgo; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public String getAttachmentName() { return attachmentName; }
    public void setAttachmentName(String attachmentName) { this.attachmentName = attachmentName; }
    public String getAttachmentType() { return attachmentType; }
    public void setAttachmentType(String attachmentType) { this.attachmentType = attachmentType; }
    public String getAttachmentPath() { return attachmentPath; }
    public void setAttachmentPath(String attachmentPath) { this.attachmentPath = attachmentPath; }
    public Integer getLikes() { return likes; }
    public void setLikes(Integer likes) { this.likes = likes; }
    public Integer getComments() { return comments; }
    public void setComments(Integer comments) { this.comments = comments; }
    public Boolean getIsLiked() { return isLiked; }
    public void setIsLiked(Boolean isLiked) { this.isLiked = isLiked; }
    public LocalDateTime getCreatedAt() { return createdAt; }
}