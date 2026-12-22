package vn.khuongviet.apartment.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "election_candidates", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"election_id", "user_id"})
})
public class ElectionCandidate extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "election_id", nullable = false)
    private Election election;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(columnDefinition = "TEXT")
    private String bio;

    @Column(name = "photo_url", length = 255)
    private String photoUrl;

    @Column(nullable = false)
    private boolean elected = false;

    public Election getElection() { return election; }
    public void setElection(Election election) { this.election = election; }
    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
    public String getPhotoUrl() { return photoUrl; }
    public void setPhotoUrl(String photoUrl) { this.photoUrl = photoUrl; }
    public boolean isElected() { return elected; }
    public void setElected(boolean elected) { this.elected = elected; }
}
