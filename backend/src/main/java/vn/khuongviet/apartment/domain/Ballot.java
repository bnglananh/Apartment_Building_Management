package vn.khuongviet.apartment.domain;

import jakarta.persistence.*;
import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "ballots", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"election_id", "apartment_id"})
})
public class Ballot extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "election_id", nullable = false)
    private Election election;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "apartment_id", nullable = false)
    private Apartment apartment;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "voter_id", nullable = false)
    private User voter;

    @ManyToMany
    @JoinTable(
            name = "ballot_choices",
            joinColumns = @JoinColumn(name = "ballot_id"),
            inverseJoinColumns = @JoinColumn(name = "candidate_id")
    )
    private Set<ElectionCandidate> choices = new HashSet<>();

    public Election getElection() { return election; }
    public void setElection(Election election) { this.election = election; }
    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment apartment) { this.apartment = apartment; }
    public User getVoter() { return voter; }
    public void setVoter(User voter) { this.voter = voter; }
    public Set<ElectionCandidate> getChoices() { return choices; }
    public void setChoices(Set<ElectionCandidate> choices) { this.choices = choices; }
}
