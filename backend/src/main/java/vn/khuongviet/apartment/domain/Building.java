package vn.khuongviet.apartment.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "buildings")
public class Building extends BaseEntity {
    @Column(nullable = false, unique = true, length = 20)
    private String code;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(name = "total_floors", nullable = false)
    private int totalFloors;

    @Column(length = 255)
    private String address;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public int getTotalFloors() { return totalFloors; }
    public void setTotalFloors(int totalFloors) { this.totalFloors = totalFloors; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
}
