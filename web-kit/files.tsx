// The component layer for the installed app.
//
// The File build gets these components from the platform kit, which only exists inside the
// platform's own build. This module is the hosted build's own version of that surface: same
// component names, same props, same class names, so the app's own style.css keeps working and
// the design stays as close as it can be. The values here were read off the published page
// (computed styles at 390px and at desktop) rather than guessed.
//
// Nothing in this file is used by the File build.

import React from 'react';
import './files.css';

type Any = Record<string, unknown>;

// ---------------------------------------------------------------- router

export type Loc = { pathname: string; search: string; hash: string };

const RouterCtx = React.createContext<{ loc: Loc; navigate: (to: string) => void }>({
    loc: { pathname: '/', search: '', hash: '' },
    navigate: () => undefined,
});

// The installed build runs from a plain folder on any host, where the path is the folder and the
// screen lives in the hash: that keeps the asset URLs relative and needs no server rewrites.
const HASH_ROUTER = Boolean((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_HASH_ROUTER === '1');

function readLoc(): Loc {
    try {
        if (HASH_ROUTER) {
            const raw = window.location.hash.replace(/^#/, '');
            const cut = raw.indexOf('?');
            const pathname = (cut >= 0 ? raw.slice(0, cut) : raw) || '/';
            const search = cut >= 0 ? raw.slice(cut) : '';
            return { pathname, search, hash: raw };
        }
        const raw = window.location.pathname.replace(/index\.html$/, '');
        return { pathname: raw || '/', search: window.location.search, hash: window.location.hash };
    } catch {
        return { pathname: '/', search: '', hash: '' };
    }
}

export function FileRouter({ children }: { children?: React.ReactNode }) {
    const [loc, setLoc] = React.useState<Loc>(readLoc);
    React.useEffect(() => {
        const onPop = () => setLoc(readLoc());
        window.addEventListener('popstate', onPop);
        window.addEventListener('hashchange', onPop);
        return () => {
            window.removeEventListener('popstate', onPop);
            window.removeEventListener('hashchange', onPop);
        };
    }, []);
    const navigate = React.useCallback((to: string) => {
        try {
            if (HASH_ROUTER) window.location.hash = to;
            else window.history.pushState({}, '', to);
        } catch {
            // a host that refuses history still gets the state below
        }
        setLoc(readLoc());
        window.scrollTo(0, 0);
    }, []);
    const value = React.useMemo(() => ({ loc, navigate }), [loc, navigate]);
    return <RouterCtx.Provider value={value}>{children}</RouterCtx.Provider>;
}

export function useLocation(): Loc {
    return React.useContext(RouterCtx).loc;
}

/** Moving to another screen from a handler, the same way a link does it. */
export function useNavigate(): (to: string) => void {
    return React.useContext(RouterCtx).navigate;
}

export function Route(_props: { path: string; element?: React.ReactNode }) {
    return null;
}

export function Routes({ children }: { children?: React.ReactNode }) {
    const { loc } = React.useContext(RouterCtx);
    let fallback: React.ReactNode = null;
    for (const child of React.Children.toArray(children)) {
        if (!React.isValidElement(child)) continue;
        const props = child.props as { path?: string; element?: React.ReactNode };
        if (props.path === '*') {
            fallback = props.element ?? null;
            continue;
        }
        if (props.path === loc.pathname) return <>{props.element ?? null}</>;
    }
    return <>{fallback}</>;
}

// ---------------------------------------------------------------- primitives

export function FileCard({
    children,
    lang,
    dir,
    ...rest
}: { children?: React.ReactNode; lang?: string; dir?: string } & Any) {
    return (
        <main className="file-card" data-width="fluid" lang={lang} dir={dir} {...(rest as Any)}>
            {children}
        </main>
    );
}

export function Header({ title, fact }: { title?: React.ReactNode; fact?: React.ReactNode }) {
    return (
        <header className="file-header">
            <h1 className="file-title">{title}</h1>
            {fact ? <p className="file-fact">{fact}</p> : null}
        </header>
    );
}

export function Group({
    label,
    heading,
    children,
}: {
    label?: React.ReactNode;
    heading?: boolean;
    children?: React.ReactNode;
}) {
    const id = React.useId();
    return (
        <section className="file-group" aria-labelledby={id}>
            {label ? (
                heading ? (
                    <h2 id={id} className="file-group-heading">
                        {label}
                    </h2>
                ) : (
                    <p id={id} className="file-group-label">
                        {label}
                    </p>
                )
            ) : null}
            {children}
        </section>
    );
}

export function Rows({ children }: { children?: React.ReactNode }) {
    return <div className="file-rows">{children}</div>;
}

export function Row({
    name,
    detail,
    value,
    valueKnown,
}: {
    name?: React.ReactNode;
    detail?: React.ReactNode;
    value?: React.ReactNode;
    valueKnown?: boolean;
}) {
    return (
        <div className="file-row">
            <div className="file-row-body">
                <div className="file-row-main">
                    <span className="file-strong">{name}</span>
                    {detail ? <span className="file-row-detail">{detail}</span> : null}
                </div>
                <bdi className={valueKnown ? 'file-known' : 'file-row-value'}>{value}</bdi>
            </div>
        </div>
    );
}

export function Facts({ items }: { items: { label: React.ReactNode; value: React.ReactNode }[] }) {
    return (
        <dl className="file-facts">
            {items.map((item, index) => (
                <div className="file-fact-pair" key={index}>
                    <dt className="file-fact-label">{item.label}</dt>
                    <dd className="file-fact-value">{item.value}</dd>
                </div>
            ))}
        </dl>
    );
}

export function Caption({ children }: { children?: React.ReactNode }) {
    return <p className="file-caption">{children}</p>;
}

export function Paragraph({ children }: { children?: React.ReactNode }) {
    return <p className="file-paragraph">{children}</p>;
}

export function Callout({
    title,
    tone,
    children,
}: {
    title?: React.ReactNode;
    tone?: string;
    children?: React.ReactNode;
}) {
    return (
        <div className="file-callout" data-tone={tone ?? 'note'}>
            {title ? <p className="file-callout-title">{title}</p> : null}
            {children ? <div className="file-callout-body">{children}</div> : null}
        </div>
    );
}

export function FileButton({
    children,
    variant = 'primary',
    selected,
    compact,
    onClick,
    disabled,
    className,
    ...rest
}: {
    children?: React.ReactNode;
    variant?: string;
    selected?: boolean;
    compact?: boolean;
    onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
    disabled?: boolean;
    className?: string;
} & Any) {
    const cls = ['file-button', compact ? 'is-compact' : '', className ?? ''].filter(Boolean).join(' ');
    return (
        <button
            type="button"
            className={cls}
            data-variant={variant}
            aria-pressed={selected === undefined ? undefined : !!selected}
            disabled={disabled}
            onClick={onClick}
            {...(rest as Any)}
        >
            {children}
        </button>
    );
}

export function NavLink({
    to,
    children,
    className,
    variant,
    onClick,
    ...rest
}: {
    to: string;
    children?: React.ReactNode;
    className?: string;
    variant?: string;
    onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
} & Any) {
    const { loc, navigate } = React.useContext(RouterCtx);
    const active = loc.pathname === to;
    const cls = [className ?? 'file-button', active ? 'is-on active' : ''].filter(Boolean).join(' ');
    return (
        <a
            href={HASH_ROUTER ? `#${to}` : to}
            className={cls}
            data-variant={variant}
            aria-current={active ? 'page' : undefined}
            onClick={(event) => {
                onClick?.(event);
                if (event.defaultPrevented) return;
                if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
                event.preventDefault();
                navigate(to);
            }}
            {...(rest as Any)}
        >
            {children}
        </a>
    );
}

export function ChoiceRow({
    label,
    options,
    value,
    onChange,
}: {
    label?: React.ReactNode;
    options: { value: string; label: React.ReactNode }[];
    value?: string;
    onChange?: (next: string) => void;
}) {
    return (
        <div className="file-control">
            {label ? <span className="file-control-label">{label}</span> : null}
            <div className="file-choice-row" role="group">
                {options.map((option) => (
                    <button
                        key={option.value}
                        type="button"
                        className="file-button is-compact"
                        data-variant="secondary"
                        aria-pressed={option.value === value}
                        onClick={() => onChange?.(option.value)}
                    >
                        {option.label}
                    </button>
                ))}
            </div>
        </div>
    );
}

export function TextField({
    label,
    value,
    onChange,
}: {
    label?: React.ReactNode;
    value?: string;
    onChange?: (next: string) => void;
}) {
    const id = React.useId();
    return (
        <div className="file-control">
            {label ? (
                <label className="file-control-label" htmlFor={id}>
                    {label}
                </label>
            ) : null}
            <input
                id={id}
                className="file-field"
                type="text"
                value={value ?? ''}
                onChange={(event) => onChange?.(event.target.value)}
            />
        </div>
    );
}

// ---------------------------------------------------------------- storage

// The platform store is what keeps a File's settings between visits. Here the same contract is
// kept by localStorage, which is what a normal page has.
function readValue<T>(key: string, initial: T): T {
    try {
        const raw = window.localStorage.getItem('salatak:' + key);
        if (raw === null) return initial;
        return JSON.parse(raw) as T;
    } catch {
        return initial;
    }
}

export function useLocalState<T>(key: string, initial: T) {
    const [value, setValue] = React.useState<T>(() => readValue(key, initial));
    const saved = React.useMemo(() => ({ ready: true, message: '' }), []);
    React.useEffect(() => {
        const onStorage = (event: StorageEvent) => {
            if (event.key !== 'salatak:' + key) return;
            setValue(readValue(key, initial));
        };
        window.addEventListener('storage', onStorage);
        return () => window.removeEventListener('storage', onStorage);
    }, [key, initial]);
    const set = React.useCallback(
        (next: T | ((prev: T) => T)) => {
            setValue((prev) => {
                const resolved = typeof next === 'function' ? (next as (prev: T) => T)(prev) : next;
                try {
                    window.localStorage.setItem('salatak:' + key, JSON.stringify(resolved));
                } catch {
                    // a page that cannot write still works for this visit
                }
                return resolved;
            });
        },
        [key],
    );
    return [value, set, saved] as const;
}
