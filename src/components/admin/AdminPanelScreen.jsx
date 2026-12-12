import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Database,
  Edit3,
  Eye,
  EyeOff,
  Gamepad2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import TopHeader from '../common/TopHeader';
import TactileCard from '../common/TactileCard';
import TactileButton from '../common/TactileButton';
import {
  createAdminGame,
  createAdminQuestion,
  deleteAdminGame,
  deleteAdminQuestion,
  fetchAdminGames,
  fetchAdminQuestions,
  toggleAdminGameStatus,
  updateAdminGame,
  updateAdminQuestion,
} from '../../services/apiService';

const EMPTY_GAME_FORM = {
  id: '',
  title: '',
  shortTitle: '',
  subtitle: '',
  duration: '5–8 mnt',
  modeLabel: 'Adu Cepat',
  rounds: 5,
  accent: 'secondary',
  iconName: 'Sparkles',
  categoryType: 'quiz',
  arenaType: 'db-quiz',
  isActive: true,
  sortOrder: 50,
};

const EMPTY_QUESTION_FORM = {
  id: '',
  questionText: '',
  answerText: '',
  mediaUrl: '',
  category: '',
  explanation: '',
  optionsRaw: '',
};

export default function AdminPanelScreen({
  isNight,
  onToggleNight,
  onBack,
  onToast,
  onCatalogUpdated,
}) {
  const [activeTab, setActiveTab] = useState('games'); // games | questions
  const [games, setGames] = useState([]);
  const [loadingGames, setLoadingGames] = useState(false);
  const [gameSearch, setGameSearch] = useState('');

  // Game Form Modal/Drawer state
  const [showGameForm, setShowGameForm] = useState(false);
  const [editingGameId, setEditingGameId] = useState(null);
  const [gameForm, setGameForm] = useState(EMPTY_GAME_FORM);
  const [savingGame, setSavingGame] = useState(false);

  // Questions state
  const [selectedGameId, setSelectedGameId] = useState('');
  const [questions, setQuestions] = useState([]);
  const [questionsTotal, setQuestionsTotal] = useState(0);
  const [questionSearch, setQuestionSearch] = useState('');
  const [questionOffset, setQuestionOffset] = useState(0);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  // Question Form state
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [editingQuestionId, setEditingQuestionId] = useState(null);
  const [questionForm, setQuestionForm] = useState(EMPTY_QUESTION_FORM);
  const [savingQuestion, setSavingQuestion] = useState(false);

  const PAGE_SIZE = 20;

  const loadGames = useCallback(async () => {
    setLoadingGames(true);
    const res = await fetchAdminGames();
    setLoadingGames(false);
    if (!res.ok) {
      onToast?.(res.error || 'Gagal memuat daftar game admin', 'error');
      return;
    }
    const list = res.data?.games || [];
    setGames(list);
    if (!selectedGameId && list.length > 0) {
      const firstDb = list.find((g) => !g.isBuiltin) || list[0];
      setSelectedGameId(firstDb.id);
    }
  }, [onToast, selectedGameId]);

  useEffect(() => {
    loadGames();
  }, [loadGames]);

  const loadQuestions = useCallback(
    async (gId, searchVal, offsetVal) => {
      if (!gId) return;
      setLoadingQuestions(true);
      const res = await fetchAdminQuestions(gId, {
        search: searchVal,
        limit: PAGE_SIZE,
        offset: offsetVal,
      });
      setLoadingQuestions(false);
      if (!res.ok) {
        onToast?.(res.error || 'Gagal memuat bank soal', 'error');
        return;
      }
      setQuestions(res.data?.items || []);
      setQuestionsTotal(res.data?.total || 0);
    },
    [onToast]
  );

  useEffect(() => {
    if (activeTab === 'questions' && selectedGameId) {
      loadQuestions(selectedGameId, questionSearch, questionOffset);
    }
  }, [activeTab, selectedGameId, questionSearch, questionOffset, loadQuestions]);

  const stats = useMemo(() => {
    const active = games.filter((g) => g.isActive).length;
    const totalQuestions = games.reduce((acc, g) => acc + (g.questionCount || 0), 0);
    return {
      total: games.length,
      active,
      inactive: games.length - active,
      totalQuestions,
    };
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = gameSearch.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.id.toLowerCase().includes(q) ||
        (g.categoryType || '').toLowerCase().includes(q)
    );
  }, [games, gameSearch]);

  const handleToggleStatus = async (game) => {
    const nextStatus = !game.isActive;
    const res = await toggleAdminGameStatus(game.id, nextStatus);
    if (!res.ok) {
      onToast?.(res.error || 'Gagal mengubah status game', 'error');
      return;
    }
    setGames((prev) => prev.map((g) => (g.id === game.id ? res.data.game : g)));
    onToast?.(`${game.shortTitle} ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}`);
    onCatalogUpdated?.();
  };

  const handleDeleteGame = async (game) => {
    if (!window.confirm(`Hapus game "${game.title}" beserta seluruh soalnya?`)) return;
    const res = await deleteAdminGame(game.id);
    if (!res.ok) {
      onToast?.(res.error || 'Gagal menghapus game', 'error');
      return;
    }
    setGames((prev) => prev.filter((g) => g.id !== game.id));
    onToast?.(`Game "${game.shortTitle}" berhasil dihapus`);
    onCatalogUpdated?.();
  };

  const openCreateGame = () => {
    setEditingGameId(null);
    setGameForm(EMPTY_GAME_FORM);
    setShowGameForm(true);
  };

  const openEditGame = (game) => {
    setEditingGameId(game.id);
    setGameForm({
      id: game.id,
      title: game.title || '',
      shortTitle: game.shortTitle || '',
      subtitle: game.subtitle || '',
      duration: game.duration || '5–8 mnt',
      modeLabel: game.modeLabel || 'Adu Cepat',
      rounds: game.rounds || 5,
      accent: game.accent || 'secondary',
      iconName: game.iconName || 'Sparkles',
      categoryType: game.categoryType || 'quiz',
      arenaType: game.arenaType || 'db-quiz',
      isActive: Boolean(game.isActive),
      sortOrder: game.sortOrder || 50,
    });
    setShowGameForm(true);
  };

  const handleSaveGame = async (e) => {
    e.preventDefault();
    setSavingGame(true);
    const payload = {
      ...gameForm,
      rounds: Number(gameForm.rounds) || 5,
      sortOrder: Number(gameForm.sortOrder) || 50,
      moods: ['santai'],
      defaultMood: 'santai',
      badgeTags: [gameForm.categoryType === 'visual' ? 'Visual' : 'Kuis'],
    };

    const res = editingGameId
      ? await updateAdminGame(editingGameId, payload)
      : await createAdminGame(payload);
    setSavingGame(false);

    if (!res.ok) {
      onToast?.(res.error || 'Gagal menyimpan game', 'error');
      return;
    }
    setShowGameForm(false);
    await loadGames();
    onToast?.(editingGameId ? 'Game diperbarui!' : 'Game baru ditambahkan!');
    onCatalogUpdated?.();
  };

  const openCreateQuestion = () => {
    setEditingQuestionId(null);
    setQuestionForm(EMPTY_QUESTION_FORM);
    setShowQuestionForm(true);
  };

  const openEditQuestion = (q) => {
    setEditingQuestionId(q.id);
    setQuestionForm({
      id: q.id,
      questionText: q.questionText || '',
      answerText: q.answerText || '',
      mediaUrl: q.mediaUrl || '',
      category: q.category || '',
      explanation: q.explanation || '',
      optionsRaw: Array.isArray(q.options) ? q.options.join(', ') : '',
    });
    setShowQuestionForm(true);
  };

  const handleSaveQuestion = async (e) => {
    e.preventDefault();
    setSavingQuestion(true);
    const options = questionForm.optionsRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const payload = {
      gameId: selectedGameId,
      questionText: questionForm.questionText.trim(),
      answerText: questionForm.answerText.trim() || options.join(', '),
      mediaUrl: questionForm.mediaUrl.trim(),
      category: questionForm.category.trim(),
      explanation: questionForm.explanation.trim(),
      options: options.length > 0 ? options : undefined,
      source: 'admin',
      mood: 'santai',
    };

    const res = editingQuestionId
      ? await updateAdminQuestion(editingQuestionId, payload)
      : await createAdminQuestion(selectedGameId, payload);
    setSavingQuestion(false);

    if (!res.ok) {
      onToast?.(res.error || 'Gagal menyimpan soal', 'error');
      return;
    }
    setShowQuestionForm(false);
    await loadQuestions(selectedGameId, questionSearch, questionOffset);
    await loadGames();
    onToast?.(editingQuestionId ? 'Soal diperbarui!' : 'Soal baru ditambahkan!');
  };

  const handleDeleteQuestion = async (qid) => {
    if (!window.confirm('Hapus soal ini secara permanen?')) return;
    const res = await deleteAdminQuestion(qid);
    if (!res.ok) {
      onToast?.(res.error || 'Gagal menghapus soal', 'error');
      return;
    }
    await loadQuestions(selectedGameId, questionSearch, questionOffset);
    await loadGames();
    onToast?.('Soal berhasil dihapus');
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <TopHeader
        showBack
        forceShowBack
        onBack={onBack}
        subtitle="TELEGRAM_ADMIN_ID Verified"
        title="Admin Panel"
        isNight={isNight}
        onToggleNight={onToggleNight}
      />

      {/* Tabs Switcher */}
      <div className="px-5 pb-3 shrink-0 space-y-3">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-[16px] bg-[#F3F4F6] dark:bg-[#27272A] border border-[#E5E7EB] dark:border-[#3F3F46]">
          <button
            type="button"
            onClick={() => setActiveTab('games')}
            className={[
              'h-10 rounded-[12px] font-bold text-xs flex items-center justify-center gap-1.5 transition-all',
              activeTab === 'games'
                ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#3B82F6] shadow-sm'
                : 'text-[#6B7280] dark:text-[#A1A1AA]',
            ].join(' ')}
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Kelola Game ({stats.total})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('questions')}
            className={[
              'h-10 rounded-[12px] font-bold text-xs flex items-center justify-center gap-1.5 transition-all',
              activeTab === 'questions'
                ? 'bg-[#FFFFFF] dark:bg-[#18181B] text-[#3B82F6] shadow-sm'
                : 'text-[#6B7280] dark:text-[#A1A1AA]',
            ].join(' ')}
          >
            <Database className="w-4 h-4" />
            <span>Bank Soal ({stats.totalQuestions.toLocaleString('id-ID')})</span>
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-10 space-y-4">
        {activeTab === 'games' ? (
          <>
            {/* Statistik Mini */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-[14px] bg-[#ECFDF5] dark:bg-[#064E3B]/40 border border-[#6EE7B7] dark:border-[#047857] py-2">
                <p className="font-display font-bold text-lg text-[#047857] dark:text-[#6EE7B7]">{stats.active}</p>
                <p className="text-[11px] font-bold text-[#065F46] dark:text-[#A7F3D0]">Aktif</p>
              </div>
              <div className="rounded-[14px] bg-[#FEF2F2] dark:bg-[#451A1A]/40 border border-[#FCA5A5] dark:border-[#991B1B] py-2">
                <p className="font-display font-bold text-lg text-[#EF4444]">{stats.inactive}</p>
                <p className="text-[11px] font-bold text-[#991B1B] dark:text-[#FECACA]">Nonaktif</p>
              </div>
              <div className="rounded-[14px] bg-[#EFF6FF] dark:bg-[#1E3A8A]/40 border border-[#93C5FD] dark:border-[#1D4ED8] py-2">
                <p className="font-display font-bold text-lg text-[#3B82F6]">{stats.totalQuestions.toLocaleString('id-ID')}</p>
                <p className="text-[11px] font-bold text-[#1E40AF] dark:text-[#BFDBFE]">Total Soal</p>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={gameSearch}
                  onChange={(e) => setGameSearch(e.target.value)}
                  placeholder="Cari ID atau nama game..."
                  className="w-full h-11 pl-9 pr-3 rounded-[14px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold focus:outline-none focus:border-[#3B82F6]"
                />
              </div>
              <TactileButton variant="primary" size="sm" onClick={openCreateGame}>
                <Plus className="w-4 h-4" />
                <span>Tambah</span>
              </TactileButton>
            </div>

            {showGameForm && (
              <TactileCard className="space-y-3 border-[#3B82F6]">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#3B82F6]" />
                    {editingGameId ? `Edit Game: ${editingGameId}` : 'Tambah Game Baru'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowGameForm(false)}
                    className="text-xs font-bold text-[#6B7280]"
                  >
                    Tutup
                  </button>
                </div>

                <form onSubmit={handleSaveGame} className="space-y-2.5 text-xs">
                  {!editingGameId && (
                    <input
                      type="text"
                      required
                      placeholder="ID Game (huruf kecil, tanpa spasi, misal: tebakhewan)"
                      value={gameForm.id}
                      onChange={(e) => setGameForm({ ...gameForm, id: e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, '') })}
                      className="w-full h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    />
                  )}
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Judul Lengkap"
                      value={gameForm.title}
                      onChange={(e) => setGameForm({ ...gameForm, title: e.target.value })}
                      className="h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    />
                    <input
                      type="text"
                      placeholder="Judul Pendek"
                      value={gameForm.shortTitle}
                      onChange={(e) => setGameForm({ ...gameForm, shortTitle: e.target.value })}
                      className="h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder="Deskripsi singkat game..."
                    value={gameForm.subtitle}
                    onChange={(e) => setGameForm({ ...gameForm, subtitle: e.target.value })}
                    className="w-full p-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={gameForm.categoryType}
                      onChange={(e) => setGameForm({ ...gameForm, categoryType: e.target.value })}
                      className="h-10 px-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    >
                      <option value="quiz">Kuis & Tebak</option>
                      <option value="visual">Visual & Audio</option>
                      <option value="logic">Kata & Logika</option>
                      <option value="couple">Couple</option>
                    </select>
                    <select
                      value={gameForm.arenaType}
                      onChange={(e) => setGameForm({ ...gameForm, arenaType: e.target.value })}
                      className="h-10 px-2 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    >
                      <option value="db-quiz">Arena Quiz Teks</option>
                      <option value="db-scramble">Arena Susun Kata/Kimia</option>
                      <option value="db-visual">Arena Tebak Gambar</option>
                      <option value="db-audio">Arena Tebak Lagu</option>
                      <option value="db-family100">Arena Family 100</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={gameForm.rounds}
                      onChange={(e) => setGameForm({ ...gameForm, rounds: e.target.value })}
                      placeholder="Ronde"
                      className="h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    />
                  </div>
                  <TactileButton type="submit" variant="secondary" size="sm" fullWidth disabled={savingGame}>
                    {savingGame ? 'Menyimpan...' : 'Simpan Game'}
                  </TactileButton>
                </form>
              </TactileCard>
            )}

            {loadingGames ? (
              <p className="text-center text-xs font-semibold text-[#6B7280] py-6">Memuat daftar game...</p>
            ) : (
              <div className="space-y-3">
                {filteredGames.map((game) => (
                  <TactileCard key={game.id} className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display font-bold text-base truncate">{game.title}</h3>
                          <span
                            className={[
                              'px-2 py-0.5 rounded-full text-[10px] font-bold',
                              game.isActive
                                ? 'bg-[#ECFDF5] text-[#047857]'
                                : 'bg-[#FEF2F2] text-[#EF4444]',
                            ].join(' ')}
                          >
                            {game.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B7280] dark:text-[#A1A1AA] mt-0.5">
                          ID: <span className="font-mono">{game.id}</span> • {game.questionCount || 0} soal • {game.rounds} ronde
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleStatus(game)}
                        title={game.isActive ? 'Nonaktifkan game' : 'Aktifkan game'}
                        className={[
                          'px-2.5 py-1.5 rounded-[12px] border text-xs font-bold flex items-center gap-1 shrink-0',
                          game.isActive
                            ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#EF4444]'
                            : 'bg-[#ECFDF5] border-[#6EE7B7] text-[#047857]',
                        ].join(' ')}
                      >
                        {game.isActive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        <span>{game.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <TactileButton variant="neutral" size="sm" onClick={() => openEditGame(game)}>
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </TactileButton>
                      <TactileButton
                        variant="neutral"
                        size="sm"
                        onClick={() => {
                          setSelectedGameId(game.id);
                          setQuestionOffset(0);
                          setActiveTab('questions');
                        }}
                      >
                        <Database className="w-3.5 h-3.5" />
                        <span>Soal</span>
                      </TactileButton>
                      <TactileButton variant="neutral" size="sm" onClick={() => handleDeleteGame(game)}>
                        <Trash2 className="w-3.5 h-3.5 text-[#EF4444]" />
                        <span className="text-[#EF4444]">Hapus</span>
                      </TactileButton>
                    </div>
                  </TactileCard>
                ))}
              </div>
            )}
          </>
        ) : (
          /* TAB BANK SOAL */
          <>
            <div className="space-y-2.5">
              <select
                value={selectedGameId}
                onChange={(e) => {
                  setSelectedGameId(e.target.value);
                  setQuestionOffset(0);
                }}
                className="w-full h-11 px-3 rounded-[14px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-bold"
              >
                {games.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title} ({g.questionCount || 0} soal)
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={questionSearch}
                    onChange={(e) => {
                      setQuestionSearch(e.target.value);
                      setQuestionOffset(0);
                    }}
                    placeholder="Cari soal atau jawaban..."
                    className="w-full h-11 pl-9 pr-3 rounded-[14px] bg-[#F9FAFB] dark:bg-[#27272A] border-2 border-[#E5E7EB] dark:border-[#3F3F46] text-sm font-semibold focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
                <TactileButton variant="primary" size="sm" onClick={openCreateQuestion}>
                  <Plus className="w-4 h-4" />
                  <span>Soal</span>
                </TactileButton>
              </div>
            </div>

            {showQuestionForm && (
              <TactileCard className="space-y-3 border-[#3B82F6]">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-sm">
                    {editingQuestionId ? 'Edit Soal' : `Tambah Soal (${selectedGameId})`}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowQuestionForm(false)}
                    className="text-xs font-bold text-[#6B7280]"
                  >
                    Tutup
                  </button>
                </div>

                <form onSubmit={handleSaveQuestion} className="space-y-2.5 text-xs">
                  <textarea
                    rows={2}
                    required
                    placeholder="Teks Pertanyaan / Soal..."
                    value={questionForm.questionText}
                    onChange={(e) => setQuestionForm({ ...questionForm, questionText: e.target.value })}
                    className="w-full p-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Jawaban Benar (teks)"
                    value={questionForm.answerText}
                    onChange={(e) => setQuestionForm({ ...questionForm, answerText: e.target.value })}
                    className="w-full h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Media URL (opsional untuk gambar/lagu)"
                    value={questionForm.mediaUrl}
                    onChange={(e) => setQuestionForm({ ...questionForm, mediaUrl: e.target.value })}
                    className="w-full h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                  />
                  <input
                    type="text"
                    placeholder="Multi-jawaban / Opsi (pisahkan koma, khusus Family 100)"
                    value={questionForm.optionsRaw}
                    onChange={(e) => setQuestionForm({ ...questionForm, optionsRaw: e.target.value })}
                    className="w-full h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Kategori / Tipe (opsional)"
                      value={questionForm.category}
                      onChange={(e) => setQuestionForm({ ...questionForm, category: e.target.value })}
                      className="h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    />
                    <input
                      type="text"
                      placeholder="Penjelasan (opsional)"
                      value={questionForm.explanation}
                      onChange={(e) => setQuestionForm({ ...questionForm, explanation: e.target.value })}
                      className="h-10 px-3 rounded-[12px] bg-[#FFFFFF] dark:bg-[#18181B] border border-[#D1D5DB] dark:border-[#3F3F46] font-semibold"
                    />
                  </div>
                  <TactileButton type="submit" variant="secondary" size="sm" fullWidth disabled={savingQuestion}>
                    {savingQuestion ? 'Menyimpan...' : 'Simpan Soal'}
                  </TactileButton>
                </form>
              </TactileCard>
            )}

            {loadingQuestions ? (
              <p className="text-center text-xs font-semibold text-[#6B7280] py-6">Memuat soal...</p>
            ) : questions.length === 0 ? (
              <TactileCard className="text-center py-6 text-xs font-semibold text-[#6B7280]">
                Belum ada soal untuk game ini.
              </TactileCard>
            ) : (
              <div className="space-y-2.5">
                {questions.map((q) => (
                  <TactileCard key={q.id} className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-bold text-[#1F2937] dark:text-[#F4F4F5] leading-snug">
                        {q.questionText}
                      </p>
                      <span className="text-[10px] font-mono text-[#9CA3AF] shrink-0">{q.source}</span>
                    </div>
                    {q.answerText && (
                      <p className="text-xs font-semibold text-[#047857] dark:text-[#6EE7B7]">
                        Jawaban: {q.answerText}
                      </p>
                    )}
                    {q.mediaUrl && (
                      <p className="text-[11px] text-[#3B82F6] truncate">{q.mediaUrl}</p>
                    )}
                    <div className="flex gap-2 pt-1">
                      <TactileButton variant="neutral" size="sm" onClick={() => openEditQuestion(q)}>
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </TactileButton>
                      <TactileButton variant="neutral" size="sm" onClick={() => handleDeleteQuestion(q.id)}>
                        <Trash2 className="w-3.5 h-3.5 text-[#EF4444]" />
                        <span className="text-[#EF4444]">Hapus</span>
                      </TactileButton>
                    </div>
                  </TactileCard>
                ))}
              </div>
            )}

            {questionsTotal > PAGE_SIZE && (
              <div className="flex items-center justify-between pt-2">
                <TactileButton
                  variant="neutral"
                  size="sm"
                  disabled={questionOffset === 0}
                  onClick={() => setQuestionOffset((o) => Math.max(0, o - PAGE_SIZE))}
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </TactileButton>
                <span className="text-xs font-bold text-[#6B7280]">
                  {questionOffset + 1}–{Math.min(questionOffset + PAGE_SIZE, questionsTotal)} dari {questionsTotal}
                </span>
                <TactileButton
                  variant="neutral"
                  size="sm"
                  disabled={questionOffset + PAGE_SIZE >= questionsTotal}
                  onClick={() => setQuestionOffset((o) => o + PAGE_SIZE)}
                >
                  <span>Next</span>
                  <ChevronRight className="w-4 h-4" />
                </TactileButton>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
