import React, { useState } from 'react';
import { FileButton, TextField } from '@instinct/files';
import { areasOf, findPath, label, type Country, type Selection } from '../lib/geo';
import type { Lang, Strings } from '../lib/i18n';
import { arabicNumber } from '../lib/arabic';

type Props = {
    lang: Lang;
    s: Strings;
    countries: Country[];
    sel: Selection;
    onSelect: (next: Selection) => void;
    onUseLocation: () => void;
    locating: boolean;
    locationFailed: boolean;
    gpsName: string | null;
};

function StepList({
    title,
    hint,
    items,
    value,
    onPick,
    lang,
    searchLabel,
    limit,
    empty,
}: {
    title: string;
    hint?: string;
    items: { ar: string; en: string }[];
    value: string;
    onPick: (ar: string) => void;
    lang: Lang;
    searchLabel?: string;
    limit?: number;
    empty: string;
}) {
    const [q, setQ] = useState('');
    const needle = q.trim().toLowerCase();
    const matched = needle ? items.filter((x) => x.ar.includes(needle) || x.en.toLowerCase().includes(needle)) : items;
    const shown = limit ? matched.slice(0, limit) : matched;

    return (
        <div className="sal-step">
            <p className="sal-step-title">{title}</p>
            {searchLabel && items.length > 8 ? (
                <TextField label={searchLabel} value={q} onChange={setQ} />
            ) : null}
            {shown.length === 0 ? <p className="sal-muted">{empty}</p> : null}
            <div className="sal-chips">
                {shown.map((item) => (
                    <FileButton
                        key={item.ar}
                        compact
                        variant="secondary"
                        selected={item.ar === value}
                        onClick={() => onPick(item.ar)}
                    >
                        {label(item, lang)}
                    </FileButton>
                ))}
            </div>
            {hint ? <p className="sal-hint">{hint}</p> : null}
            {limit && matched.length > limit ? (
                <p className="sal-hint">
                    <bdi dir="ltr">
                        {lang === 'ar' ? arabicNumber(shown.length) : shown.length} /{' '}
                        {lang === 'ar' ? arabicNumber(matched.length) : matched.length}
                    </bdi>
                </p>
            ) : null}
        </div>
    );
}

export function LocationPicker({ lang, s, countries, sel, onSelect, onUseLocation, locating, locationFailed, gpsName }: Props) {
    const { country, city, areas, area } = findPath(countries, sel);
    const path = Array.from(new Set([label(country, lang), label(city, lang), label(area, lang)])).join(' · ');
    const cityHint =
        city.areas.length > 12
            ? lang === 'ar'
                ? `${arabicNumber(Math.min(12, city.areas.length))} / ${arabicNumber(city.areas.length)}`
                : `${Math.min(12, city.areas.length)} / ${city.areas.length}`
            : undefined;

    return (
        <div className="sal-place">
            <p className="sal-path">{path}</p>
            <div className="sal-place-actions">
                <FileButton compact variant="secondary" selected={Boolean(gpsName)} onClick={onUseLocation} disabled={locating}>
                    {locating ? s.locating : gpsName ? gpsName : s.myLocation}
                </FileButton>
            </div>
            {locationFailed ? <p className="sal-warn">{s.locationFailed}</p> : null}
            <StepList
                title={s.country}
                items={countries}
                value={country.ar}
                lang={lang}
                searchLabel={s.search}
                limit={12}
                empty={s.noMatch}
                onPick={(next) => {
                    const nextCountry = countries.find((x) => x.ar === next) ?? countries[0];
                    const nextCity = nextCountry.cities[0];
                    const nextArea = areasOf(nextCity)[0];
                    onSelect({ countryId: nextCountry.ar, cityId: nextCity.ar, areaId: nextArea.ar });
                }}
            />
            <StepList
                title={s.city}
                hint={cityHint}
                items={country.cities}
                value={city.ar}
                lang={lang}
                searchLabel={s.search}
                limit={12}
                empty={s.noMatch}
                onPick={(next) => {
                    const nextCity = country.cities.find((x) => x.ar === next) ?? country.cities[0];
                    onSelect({ countryId: country.ar, cityId: nextCity.ar, areaId: areasOf(nextCity)[0].ar });
                }}
            />
            <StepList
                title={s.area}
                items={areas}
                value={area.ar}
                lang={lang}
                empty={s.noMatch}
                onPick={(next) => onSelect({ countryId: country.ar, cityId: city.ar, areaId: next })}
            />
        </div>
    );
}
