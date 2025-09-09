const API_KEY = import.meta.env.VITE_OODS_KEY;

interface GetEventsParams {
    sport?: string;
    league?: string;
    status?: string;
    limit?: number;
}

export async function getBookmakers(): Promise<{ name: string }[]> {
    try {
        const res = await fetch(
            `https://api.odds-api.io/v3/bookmakers?apiKey=${API_KEY}`
        );

        if (!res.ok) {
            throw new Error(`Error en la API: ${res.status}`);
        }

        const data = await res.json();

        if (Array.isArray(data)) {
            const allowedBookmakers = [
                "Coolbet",
                "Stake",
                "Betsafe",
                "1xbet",
                "Apuesta Total",
                "Bet365",
                "Betano",
            ];
            return data.filter((bookmaker) =>
                allowedBookmakers.includes(bookmaker.name)
            );
        }

        return [];
    } catch (error) {
        console.error("Error obteniendo bookmakers:", error);
        return [];
    }
}

export async function getLeagues() {
    try {
        const res = await fetch(
            `https://api.odds-api.io/v3/leagues?apiKey=${API_KEY}&sport=football`
        );

        if (!res.ok) {
            throw new Error(`Error en la API: ${res.status}`);
        }

        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Error obteniendo ligas:", error);
        return [];
    }
}

export async function getEvents(params: GetEventsParams = {}) {
    try {
        const baseUrl = "https://api.odds-api.io/v3/events";
        const url = new URL(baseUrl);

        url.searchParams.append("apiKey", API_KEY);

        if (params.sport) url.searchParams.append("sport", params.sport);
        if (params.league) url.searchParams.append("league", params.league);
        if (params.status) url.searchParams.append("status", params.status);
        if (params.limit) url.searchParams.append("limit", String(params.limit));

        const res = await fetch(url.toString());

        if (!res.ok) {
            throw new Error(`Error en la API: ${res.status}`);
        }

        const data = await res.json();

        return data.filter((event: any) => event.status === "pending");
    } catch (error) {
        console.error("Error obteniendo eventos:", error);
        return [];
    }
}

export async function getOddsEvent(eventId: string, bookmakers: string) {
    try {
        const url = `https://api.odds-api.io/v3/odds?apiKey=${API_KEY}&eventId=${eventId}&bookmakers=${encodeURIComponent(
            bookmakers
        )}`;

        const res = await fetch(url);

        if (!res.ok) {
            throw new Error(`Error en la API: ${res.status}`);
        }

        const data = await res.json();
        return data;
    } catch (error) {
        console.error("Error obteniendo odds:", error);
        return null;
    }
}
