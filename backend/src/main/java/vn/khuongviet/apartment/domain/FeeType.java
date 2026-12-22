package vn.khuongviet.apartment.domain;

import jakarta.persistence.*;
import vn.khuongviet.apartment.domain.enums.FeeCalcMethod;
import vn.khuongviet.apartment.domain.enums.VehicleType;
import java.math.BigDecimal;

@Entity
@Table(name = "fee_types")
public class FeeType extends BaseEntity {
    @Column(nullable = false, unique = true, length = 40)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "calc_method", nullable = false, length = 30)
    private FeeCalcMethod calcMethod;

    @Column(name = "unit_price", nullable = false, precision = 14, scale = 2)
    private BigDecimal unitPrice;

    @Column(length = 40)
    private String unit;

    @Column(length = 255)
    private String tiers;

    @Enumerated(EnumType.STRING)
    @Column(name = "vehicle_type", length = 30)
    private VehicleType vehicleType;

    @Column(nullable = false)
    private boolean active = true;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public FeeCalcMethod getCalcMethod() { return calcMethod; }
    public void setCalcMethod(FeeCalcMethod calcMethod) { this.calcMethod = calcMethod; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public String getTiers() { return tiers; }
    public void setTiers(String tiers) { this.tiers = tiers; }
    public VehicleType getVehicleType() { return vehicleType; }
    public void setVehicleType(VehicleType vehicleType) { this.vehicleType = vehicleType; }
    public boolean isActive() { return active; }
    public void setActive(boolean active) { this.active = active; }
}
