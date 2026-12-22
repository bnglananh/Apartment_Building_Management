package vn.khuongviet.apartment.domain;

import jakarta.persistence.*;
import vn.khuongviet.apartment.domain.enums.MeterType;

@Entity
@Table(name = "meter_readings", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"apartment_id", "billing_period", "meter_type"})
})
public class MeterReading extends BaseEntity {
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "apartment_id", nullable = false)
    private Apartment apartment;

    @Column(name = "billing_period", nullable = false, length = 7)
    private String billingPeriod;

    @Enumerated(EnumType.STRING)
    @Column(name = "meter_type", nullable = false, length = 20)
    private MeterType meterType;

    @Column(name = "old_index", nullable = false)
    private int oldIndex;

    @Column(name = "new_index", nullable = false)
    private int newIndex;

    public Apartment getApartment() { return apartment; }
    public void setApartment(Apartment apartment) { this.apartment = apartment; }
    public String getBillingPeriod() { return billingPeriod; }
    public void setBillingPeriod(String billingPeriod) { this.billingPeriod = billingPeriod; }
    public MeterType getMeterType() { return meterType; }
    public void setMeterType(MeterType meterType) { this.meterType = meterType; }
    public int getOldIndex() { return oldIndex; }
    public void setOldIndex(int oldIndex) { this.oldIndex = oldIndex; }
    public int getNewIndex() { return newIndex; }
    public void setNewIndex(int newIndex) { this.newIndex = newIndex; }
}
