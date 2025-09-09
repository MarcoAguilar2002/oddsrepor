import { useEffect, useState } from "react";
import {
  getBookmakers,
  getEvents,
  getLeagues,
  getOddsEvent,
} from "./lib/getEvents";
import {
  Autocomplete,
  TextField,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
} from "@mui/material";

interface Bookmaker {
  name: string;
}

interface League {
  name: string;
  slug: string;
}

interface Event {
  id: string;
  home: string;
  away: string;
  status: string;
  date: string;
}

interface OddsRow {
  bookmaker: string;
  url?: string;
  home: string | number;
  draw: string | number;
  away: string | number;
}

function App() {
  const [bookmakers, setBookmakers] = useState<Bookmaker[]>([]);
  const [selectedBookmakers, setSelectedBookmakers] = useState<string[]>([]);

  const [events, setEvents] = useState<Event[]>([]);
  const [leagues, setLeagues] = useState<League[]>([]);
  const [selectedLeague, setSelectedLeague] = useState<string>("");

  const [search, setSearch] = useState<string>("");

  // 🔹 Estados para búsqueda por ID manual
  const [eventIdInput, setEventIdInput] = useState<string>("");
  const [manualEvent, setManualEvent] = useState<Event | null>(null);
  const [oddsTable, setOddsTable] = useState<OddsRow[]>([]);

  // cargar listas iniciales
  useEffect(() => {
    async function loadBookmakers() {
      const data: Bookmaker[] = await getBookmakers();
      setBookmakers(data);
    }

    async function loadLeagues() {
      const data: League[] = await getLeagues();
      setLeagues(data);
    }

    loadBookmakers();
    loadLeagues();
  }, []);

  // cargar eventos de la liga
  useEffect(() => {
    async function loadEvents() {
      if (!selectedLeague) return;
      const data: Event[] = await getEvents({
        sport: "football",
        league: selectedLeague,
        status: "pending",
        limit: 20,
      });
      setEvents(data);
    }

    loadEvents();
  }, [selectedLeague]);

  // 🚀 Buscar evento manualmente por ID
  async function handleSearchById() {
    if (!eventIdInput) {
      alert("Debes ingresar un ID de evento");
      return;
    }

    if (selectedBookmakers.length === 0) {
      alert("Debes seleccionar al menos una casa de apuestas");
      return;
    }

    const oddsData = await getOddsEvent(
      eventIdInput,
      selectedBookmakers.join(",")
    );

    if (!oddsData || !oddsData.bookmakers) {
      alert("No se encontraron cuotas para este evento");
      return;
    }

    console.log("📊 Odds API response:", oddsData);

    // Guardamos info del evento
    setManualEvent({
      id: eventIdInput,
      home: oddsData.home || "Equipo Local",
      away: oddsData.away || "Equipo Visitante",
      status: oddsData.status || "pending",
      date: oddsData.date || new Date().toISOString(),
    });

    // Mapeamos cuotas en el nuevo formato
    const rows: OddsRow[] = Object.entries(oddsData.bookmakers).map(
      ([bookmakerName, markets]: [string, any]) => {
        const ml = markets.find((m: any) => m.name === "ML");
        const odds = ml?.odds?.[0] || {};
        return {
          bookmaker: bookmakerName,
          url: oddsData.urls?.[bookmakerName],
          home: odds.home ?? "-",
          draw: odds.draw ?? "-",
          away: odds.away ?? "-",
        };
      }
    );

    setOddsTable(rows);
  }

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      return date.toLocaleString("es-ES", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const filteredEvents = events.filter(
    (event) =>
      event.home.toLowerCase().includes(search.toLowerCase()) ||
      event.away.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="font-bold p-4">
      {/* ------------------- LEAGUES ------------------- */}
      <h1 className="text-2xl mt-6 mb-4">Leagues</h1>
      {leagues.length > 0 ? (
        <Autocomplete<League>
          disablePortal
          options={leagues}
          getOptionLabel={(option) => option.name}
          onChange={(_, value) => setSelectedLeague(value?.slug || "")}
          renderInput={(params) => (
            <TextField {...params} label="Selecciona una liga" />
          )}
        />
      ) : (
        <p>Cargando leagues...</p>
      )}

      {/* ------------------- SEARCH ------------------- */}
      {events.length > 0 && (
        <div className="mt-6 mb-4">
          <TextField
            fullWidth
            label="Buscar evento (por equipo)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}

      {/* ------------------- EVENTS TABLE ------------------- */}
      <h1 className="text-2xl mt-6 mb-4">Eventos</h1>
      {filteredEvents.length > 0 ? (
        <TableContainer component={Paper} style={{ maxHeight: 500 }}>
          <Table stickyHeader>
            <TableHead>
              <TableRow>
                <TableCell>ID</TableCell>
                <TableCell>Partido</TableCell>
                <TableCell>Estado</TableCell>
                <TableCell>Fecha</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredEvents.map((event) => (
                <TableRow key={event.id}>
                  <TableCell>{event.id}</TableCell>
                  <TableCell>
                    {event.home} vs {event.away}
                  </TableCell>
                  <TableCell style={{ color: "red" }}>
                    {event.status}
                  </TableCell>
                  <TableCell style={{ color: "blue" }}>
                    {formatDate(event.date)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : selectedLeague ? (
        <p>No hay eventos disponibles para esta liga.</p>
      ) : (
        <p>Selecciona una liga para ver los partidos.</p>
      )}

      {/* ------------------- SEARCH BY EVENT ID ------------------- */}
      <h1 className="text-2xl mt-6 mb-4">Buscar Evento por ID</h1>
      <div className="flex gap-4">
        <TextField
          label="Ingresa ID de evento"
          value={eventIdInput}
          onChange={(e) => setEventIdInput(e.target.value)}
          fullWidth
        />
        <Button
          variant="contained"
          color="primary"
          onClick={handleSearchById}
          disabled={!eventIdInput}
        >
          Buscar
        </Button>
      </div>

      {/* ------------------- BOOKMAKERS ------------------- */}
      <h1 className="text-2xl mt-6 mb-4">Bookmakers</h1>
      {bookmakers.length > 0 ? (
        <Autocomplete<Bookmaker, true>
          multiple
          disableCloseOnSelect
          options={bookmakers}
          getOptionLabel={(option) => option.name}
          onChange={(_, values) =>
            setSelectedBookmakers(values.map((b) => b.name))
          }
          renderInput={(params) => (
            <TextField {...params} label="Selecciona uno o más bookmakers" />
          )}
        />
      ) : (
        <p>Cargando bookmakers...</p>
      )}

      {/* ------------------- ODDS TABLE ------------------- */}
      {manualEvent && oddsTable.length > 0 && (
        <>
          <h1 className="text-2xl mt-6 mb-4">
            Cuotas para {manualEvent.home} vs {manualEvent.away}
          </h1>
          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Casa</TableCell>
                  <TableCell>Home</TableCell>
                  <TableCell>Draw</TableCell>
                  <TableCell>Away</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {oddsTable.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      {row.url ? (
                        <a
                          href={row.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 underline"
                        >
                          {row.bookmaker}
                        </a>
                      ) : (
                        row.bookmaker
                      )}
                    </TableCell>
                    <TableCell>{row.home}</TableCell>
                    <TableCell>{row.draw}</TableCell>
                    <TableCell>{row.away}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}
    </div>
  );
}

export default App;
