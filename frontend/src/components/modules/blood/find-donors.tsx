"use client";

import { SearchIcon } from "lucide-react";
import { useState } from "react";
import EmptyState from "@/components/common/empty-state";
import PageHeader from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { BLOOD_COMPONENT_OPTIONS, BLOOD_GROUP_OPTIONS } from "@/constants";
import { useFindNearbyDonors } from "@/hooks";
import type { BloodComponent, BloodGroup, NearbyDonorsParams } from "@/types";
import { formatDate, getErrorMessage } from "@/utils";
import BloodGroupBadge from "./blood-badge";

export default function FindDonors() {
  const [group, setGroup] = useState<BloodGroup>("O_POSITIVE");
  const [component, setComponent] = useState<BloodComponent>("WHOLE_BLOOD");
  const [city, setCity] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [radius, setRadius] = useState("10");
  const [params, setParams] = useState<NearbyDonorsParams | null>(null);
  const [formError, setFormError] = useState("");

  const { data, isFetching, isError, error } = useFindNearbyDonors(params);

  const search = () => {
    const hasGeo = lat.trim() !== "" && lng.trim() !== "";
    if (!hasGeo && !city.trim()) {
      setFormError("Enter a city, or latitude and longitude.");
      return;
    }
    setFormError("");
    setParams({
      bloodGroup: group,
      component,
      city: city.trim() || undefined,
      lat: hasGeo ? Number(lat) : undefined,
      lng: hasGeo ? Number(lng) : undefined,
      radiusKm: Number(radius) || 10,
      limit: 50,
    });
  };

  const useMyLocation = () =>
    navigator.geolocation?.getCurrentPosition((pos) => {
      setLat(pos.coords.latitude.toFixed(5));
      setLng(pos.coords.longitude.toFixed(5));
    });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Find nearby donors"
        description="Search eligible, available donors whose blood group is compatible with the patient."
      />
      <Card>
        <CardContent className="grid gap-3 pt-6 sm:grid-cols-2 lg:grid-cols-4">
          <Select items={BLOOD_GROUP_OPTIONS} value={group} onValueChange={(v) => v && setGroup(v as BloodGroup)}>
            <SelectTrigger aria-label="Patient blood group"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {BLOOD_GROUP_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>Patient {o.label}</SelectItem>))}
            </SelectContent>
          </Select>
          <Select items={BLOOD_COMPONENT_OPTIONS} value={component} onValueChange={(v) => v && setComponent(v as BloodComponent)}>
            <SelectTrigger aria-label="Component"><SelectValue /></SelectTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {BLOOD_COMPONENT_OPTIONS.map((o) => (<SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>))}
            </SelectContent>
          </Select>
          <Input placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <Input placeholder="Radius (km)" value={radius} onChange={(e) => setRadius(e.target.value)} />
          <Input placeholder="Latitude (optional)" value={lat} onChange={(e) => setLat(e.target.value)} />
          <Input placeholder="Longitude (optional)" value={lng} onChange={(e) => setLng(e.target.value)} />
          <Button variant="outline" type="button" onClick={useMyLocation}>Use my location</Button>
          <Button type="button" onClick={search} disabled={isFetching}>
            <SearchIcon /> Search
          </Button>
          {formError && <p className="text-sm text-destructive sm:col-span-2 lg:col-span-4">{formError}</p>}
        </CardContent>
      </Card>

      {!params ? null : isFetching ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : isError ? (
        <EmptyState title="Search failed" description={getErrorMessage(error)} />
      ) : !data?.data.donors.length ? (
        <EmptyState title="No eligible donors found" description="Try a larger radius or another city." />
      ) : (
        <div className="rounded-xl border">
          <div className="border-b p-3 text-sm text-muted-foreground">
            {data.data.total} eligible donor(s) found, showing the best matches.
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Donor</TableHead>
                <TableHead>Blood</TableHead>
                <TableHead>Distance</TableHead>
                <TableHead className="hidden md:table-cell">Area</TableHead>
                <TableHead className="hidden md:table-cell">Last donation</TableHead>
                <TableHead>Contact</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.data.donors.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell><BloodGroupBadge group={d.bloodGroup} /></TableCell>
                  <TableCell>{d.distanceKm != null ? `${d.distanceKm.toFixed(1)} km` : "same city"}</TableCell>
                  <TableCell className="hidden md:table-cell">{d.area ?? d.city ?? "—"}</TableCell>
                  <TableCell className="hidden md:table-cell">{d.lastDonationDate ? formatDate(d.lastDonationDate) : "Never"}</TableCell>
                  <TableCell>{d.contactNumber ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
