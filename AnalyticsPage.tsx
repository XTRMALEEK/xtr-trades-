
import React, { useState, useRef, useEffect } from 'react';
import { RichGoal, VisionBoardItem, SubTask } from '../types';
import { useStickyState } from '../hooks/useStickyState';

const DEMO_VISION_ITEMS: VisionBoardItem[] = [
    { 
        id: 'vb-1', 
        imageUrl: 'https://images.unsplash.com/photo-1542282088-fe8426682b8f?auto=format&fit=crop&q=80', 
        width: 1, 
        height: 1, 
        title: 'Dream Car', 
        deadline: new Date(new Date().setFullYear(new Date().getFullYear() + 1)).toISOString()
    },
    { 
        id: 'vb-2', 
        imageUrl: 'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80', 
        width: 1, 
        height: 1, 
        title: 'Penthouse', 
        caption: 'NYC Skyline View',
        deadline: new Date(new Date().setFullYear(new Date().getFullYear() + 3)).toISOString() 
    }
];

const DEMO_GOALS: RichGoal[] = [
    {
        id: 'g-daily',
        title: 'Daily Process',
        category: 'Daily',
        status: 'In Progress',
        progress: 0,
        description: 'Core routine for trading consistency.',
        subTasks: [
            { id: 'd1', text: 'Pre-market Analysis (Levels)', isCompleted: true },
            { id: 'd2', text: 'Check Economic Calendar', isCompleted: true },
            { id: 'd3', text: 'Review Active Watchlist', isCompleted: false },
            { id: 'd4', text: 'Mid-day Journal Update', isCompleted: false },
            { id: 'd5', text: 'End of Day Review', isCompleted: false }
        ],
        startDate: new Date(new Date().setHours(0,0,0,0)).toISOString(),
        deadline: new Date(new Date().setHours(23,59,59,999)).toISOString()
    },
    {
        id: 'g-weekly',
        title: 'Weekly Objectives',
        category: 'Weekly',
        status: 'In Progress',
        progress: 0,
        description: 'Focus areas for the trading week.',
        subTasks: [
            { id: 'w1', text: 'Review previous week trades', isCompleted: true },
            { id: 'w2', text: 'Plan key levels for SPY/QQQ', isCompleted: false },
            { id: 'w3', text: 'No "C" Setup trades taken', isCompleted: false },
            { id: 'w4', text: 'Maintain > 2.0 Profit Factor', isCompleted: false }
        ],
        startDate: new Date(new Date().setDate(new Date().getDate() - 2)).toISOString(),
        deadline: new Date(new Date().setDate(new Date().getDate() + 5)).toISOString()
    }
];

const getCountdown = (dateStr?: string) => {
  if (!dateStr) return null;
  const target = new Date(dateStr).getTime();
  const now = new Date().getTime();
  const diff = target - now;
  
  if (diff < 0) return "Expired";
  
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  if (days > 365) return `${Math.floor(days/365)} years left`;
  if (days > 30) return `${Math.floor(days/30)} months left`;
  if (days === 0) {
      const hours = Math.floor(diff / (1000 * 60 * 60));
      return `${hours}h left`;
  }
  return `${days} days left`;
};

const getTimeProgress = (startDate?: string, deadline?: string) => {
    if (!startDate || !deadline) return 0;
    const start = new Date(startDate).getTime();
    const end = new Date(deadline).getTime();
    const now = new Date().getTime();
    
    if (now < start) return 0;
    if (now > end) return 100;
    if (start >= end) return 100;
    
    const total = end - start;
    const elapsed = now - start;
    return Math.min(100, Math.max(0, (elapsed / total) * 100));
};

const GoalsPage: React.FC<{ userId?: string | null; defaultCategory?: 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' }> = ({ userId, defaultCategory }) => {
    
    const [activeTab, setActiveTab] = useStickyState<'vision' | 'goals'>('goals', 'ui_goals_activeTab', userId);
    const [goalCategory, setGoalCategory] = useStickyState(defaultCategory || 'Daily', 'ui_goals_category', userId);
    
    const [visionBoardItems, setVisionBoardItems] = useStickyState<VisionBoardItem[]>([], 'visionBoard', userId);
    const [goals, setGoals] = useStickyState<RichGoal[]>([], 'richGoals', userId);
    
    // Vision Board Input State
    const [isVisionModalOpen, setIsVisionModalOpen] = useState(false);
    const [newVisionTitle, setNewVisionTitle] = useState('');
    const [newVisionDate, setNewVisionDate] = useState('');
    const [tempImage, setTempImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Goal Input State
    const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
    const [newGoalTitle, setNewGoalTitle] = useState('');
    const [newGoalDate, setNewGoalDate] = useState('');
    const [newGoalDesc, setNewGoalDesc] = useState('');
    const [newGoalTasks, setNewGoalTasks] = useState<string>(''); // Textarea for bulk add

    // Load Demo Data if empty
    useEffect(() => {
        if (visionBoardItems.length === 0) {
            setVisionBoardItems(DEMO_VISION_ITEMS);
        }
        if (goals.length === 0) {
            setGoals(DEMO_GOALS);
        }
    }, []); 

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if(file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setTempImage(reader.result as string);
                setIsVisionModalOpen(true);
            };
            reader.readAsDataURL(file);
        }
        e.target.value = '';
    };

    const handleSaveVisionItem = (e: React.FormEvent) => {
        e.preventDefault();
        if (!tempImage) return;
        
        const newItem: VisionBoardItem = { 
            id: Date.now().toString(), 
            imageUrl: tempImage, 
            width: 1, 
            height: 1, 
            title: newVisionTitle || 'Untitled Vision',
            deadline: newVisionDate
        };
        
        setVisionBoardItems([...visionBoardItems, newItem]);
        setIsVisionModalOpen(false);
        setNewVisionTitle('');
        setNewVisionDate('');
        setTempImage(null);
    };

    const handleSaveGoal = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newGoalTitle) return;

        const subTasks: SubTask[] = newGoalTasks.split('\n').filter(t => t.trim()).map((text, idx) => ({
            id: `task-${Date.now()}-${idx}`,
            text: text.trim(),
            isCompleted: false
        }));

        const newGoal: RichGoal = {
            id: Date.now().toString(),
            title: newGoalTitle,
            description: newGoalDesc,
            category: goalCategory as any,
            status: 'In Progress',
            progress: 0,
            startDate: new Date().toISOString(),
            deadline: newGoalDate,
            subTasks: subTasks
        };

        setGoals([...goals, newGoal]);
        setIsGoalModalOpen(false);
        setNewGoalTitle('');
        setNewGoalDesc('');
        setNewGoalDate('');
        setNewGoalTasks('');
    };

    const toggleTask = (goalId: string, taskId: string) => {
        setGoals(prevGoals => prevGoals.map(goal => {
            if (goal.id !== goalId) return goal;
            
            const updatedTasks = goal.subTasks.map(task => 
                task.id === taskId ? { ...task, isCompleted: !task.isCompleted } : task
            );
            
            const completedCount = updatedTasks.filter(t => t.isCompleted).length;
            const progress = updatedTasks.length > 0 
                ? Math.round((completedCount / updatedTasks.length) * 100) 
                : 0;

            return { ...goal, subTasks: updatedTasks, progress };
        }));
    };

    const addTaskToGoal = (goalId: string, text: string) => {
        if (!text.trim()) return;
        setGoals(prevGoals => prevGoals.map(goal => {
            if (goal.id !== goalId) return goal;
            const newSubTasks = [...goal.subTasks, { id: Date.now().toString(), text, isCompleted: false }];
            const completedCount = newSubTasks.filter(t => t.isCompleted).length;
            const progress = Math.round((completedCount / newSubTasks.length) * 100);
            return { ...goal, subTasks: newSubTasks, progress };
        }));
    };

    const removeTaskFromGoal = (goalId: string, taskId: string) => {
        if (!window.confirm("Remove this item?")) return;
        setGoals(prevGoals => prevGoals.map(goal => {
            if (goal.id !== goalId) return goal;
            const newSubTasks = goal.subTasks.filter(t => t.id !== taskId);
            const completedCount = newSubTasks.filter(t => t.isCompleted).length;
            const progress = newSubTasks.length > 0 ? Math.round((completedCount / newSubTasks.length) * 100) : 0;
            return { ...goal, subTasks: newSubTasks, progress };
        }));
    };

    const deleteGoal = (goalId: string) => {
        if (window.confirm("Delete this entire goal?")) {
            setGoals(prev => prev.filter(g => g.id !== goalId));
        }
    };

    const categories: ('Daily' | 'Weekly' | 'Monthly' | 'Yearly')[] = ['Daily', 'Weekly', 'Monthly', 'Yearly'];

    return (
        <div className="max-w-[1600px] mx-auto pb-20 animate-fade-in px-4">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-end mb-10 gap-6">
                <div>
                    <h1 className="text-5xl font-black text-gray-900 dark:text-white tracking-tighter mb-2">VISION & TARGETS</h1>
                    <p className="text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest text-sm">Manifest. Execute. Achieve.</p>
                </div>
                <div className="glass p-1 rounded-2xl bg-gray-200 dark:bg-black/40 flex">
                    <button 
                        onClick={() => setActiveTab('goals')} 
                        className={`px-8 py-3 rounded-xl font-bold uppercase text-xs tracking-widest transition-all ${
                            activeTab === 'goals' 
                            ? 'bg-white text-black shadow-md dark:shadow-glow' 
                            : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                        }`}
                    >
                        Goals
                    </button>
                    <button 
                        onClick={() => setActiveTab('vision')} 
                        className={`px-8 py-3 rounded-xl font-bold uppercase text-xs tracking-widest transition-all ${
                            activeTab === 'vision' 
                            ? 'bg-white text-black shadow-md dark:shadow-glow' 
                            : 'text-gray-500 hover:text-gray-900 dark:hover:text-white'
                        }`}
                    >
                        Vision Board
                    </button>
                </div>
            </div>

            {/* --- VISION BOARD TAB (REDESIGNED) --- */}
            {activeTab === 'vision' && (
                <div className="space-y-12">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl font-black text-gray-900 dark:text-white uppercase tracking-wider">The Gallery</h2>
                        <button 
                            onClick={() => fileInputRef.current?.click()} 
                            className="bg-accent-600 hover:bg-accent-700 text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-lg transition-transform hover:scale-105"
                        >
                            + Add Memory
                        </button>
                        <input type="file" ref={fileInputRef} onChange={handleImageSelect} className="hidden" accept="image/*" />
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8 pb-10">
                        {visionBoardItems.length === 0 && <div className="col-span-full text-center text-gray-400 italic py-20">Your vision board is empty. Start adding targets.</div>}
                        
                        {visionBoardItems.map((item, index) => {
                            // Random rotation for polaroid effect (-2deg to 2deg)
                            const rotate = (index % 2 === 0 ? -2 : 2) + (Math.random() * 2 - 1); 
                            
                            return (
                                <div 
                                    key={item.id} 
                                    className="group relative bg-white dark:bg-[#1a1a1a] p-3 pb-8 shadow-xl hover:shadow-2xl transition-all duration-500 hover:scale-105 hover:z-20 hover:rotate-0 transform"
                                    style={{ transform: `rotate(${rotate}deg)` }}
                                >
                                    {/* Pin/Tape Effect */}
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-24 h-8 bg-yellow-100/50 dark:bg-white/10 rotate-1 backdrop-blur-sm shadow-sm pointer-events-none z-10"></div>

                                    {/* Image */}
                                    <div className="aspect-square bg-gray-100 dark:bg-black/20 overflow-hidden mb-4">
                                        <img src={item.imageUrl} className="w-full h-full object-cover filter contrast-[1.05] brightness-90 group-hover:brightness-100 transition-all duration-500" alt="Vision" />
                                    </div>

                                    {/* Caption */}
                                    <div className="text-center px-2">
                                        <h3 className="font-handwriting text-xl md:text-2xl text-gray-800 dark:text-gray-100 leading-none mb-1">{item.title}</h3>
                                        {item.deadline && <p className="text-xs font-mono text-gray-400 uppercase tracking-widest">{getCountdown(item.deadline)}</p>}
                                    </div>

                                    <button 
                                        onClick={(e) => { e.stopPropagation(); setVisionBoardItems(visionBoardItems.filter(v => v.id !== item.id)); }}
                                        className="absolute top-2 right-2 bg-red-500 text-white w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600 shadow-md"
                                    >
                                        ×
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* --- GOALS TAB --- */}
            {activeTab === 'goals' && (
                <div className="space-y-8">
                    {/* Category Tabs */}
                    <div className="flex overflow-x-auto gap-3 pb-2 hide-scrollbar">
                        {categories.map(cat => (
                            <button 
                                key={cat} 
                                onClick={() => setGoalCategory(cat)}
                                className={`px-6 py-3 rounded-xl font-black text-sm uppercase tracking-wide transition-all whitespace-nowrap border-2 ${
                                    goalCategory === cat 
                                    ? 'bg-accent-600 border-accent-600 text-white shadow-lg' 
                                    : 'bg-transparent border-gray-200 dark:border-white/10 text-gray-500 dark:text-gray-400 hover:border-accent-500 hover:text-accent-500' 
                                }`}
                            >
                                {cat} Protocol
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                        {/* New Goal Button Card */}
                        <button 
                            onClick={() => setIsGoalModalOpen(true)}
                            className="min-h-[250px] rounded-3xl border-2 border-dashed border-gray-300 dark:border-white/10 hover:border-accent-500 hover:bg-accent-50/50 dark:hover:bg-accent-900/10 transition-all group flex flex-col items-center justify-center gap-4"
                        >
                            <div className="w-16 h-16 rounded-full bg-white dark:bg-white/5 shadow-sm flex items-center justify-center text-gray-400 group-hover:text-accent-500 transition-colors">
                                <span className="text-3xl font-light">+</span>
                            </div>
                            <span className="font-bold text-gray-400 group-hover:text-accent-600 uppercase tracking-widest text-sm">Create New Target</span>
                        </button>

                        {goals.filter(g => g.category === goalCategory).map(goal => {
                            const timeProgress = getTimeProgress(goal.startDate, goal.deadline);
                            return (
                                <div key={goal.id} className="bg-white dark:bg-[#1a1a1a] rounded-3xl p-6 shadow-xl border border-gray-100 dark:border-white/5 flex flex-col justify-between hover:shadow-2xl transition-all relative overflow-hidden group">
                                    <div className="absolute top-0 left-0 w-1 h-full bg-accent-500"></div>
                                    
                                    <div className="mb-6">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent-500 bg-accent-50 dark:bg-accent-900/20 px-2 py-1 rounded">{goal.status}</span>
                                            <button onClick={() => deleteGoal(goal.id)} className="text-gray-300 hover:text-red-500 transition-colors">✕</button>
                                        </div>
                                        <h3 className="text-2xl font-black text-gray-900 dark:text-white leading-tight">{goal.title}</h3>
                                        <p className="text-sm text-gray-500 dark:text-gray-400 mt-2 line-clamp-2">{goal.description || 'No description'}</p>
                                    </div>
                                    
                                    {/* Progress Ring or Bar */}
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-end">
                                            <span className="text-4xl font-black text-gray-900 dark:text-white">{goal.progress}%</span>
                                            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Completion</span>
                                        </div>
                                        <div className="h-3 w-full bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                                            <div 
                                                className="h-full bg-accent-600 rounded-full transition-all duration-700 ease-out" 
                                                style={{width: `${goal.progress}%`}}
                                            />
                                        </div>
                                    </div>

                                    {/* Checklist Preview */}
                                    <div className="mt-6 pt-6 border-t border-gray-100 dark:border-white/5 space-y-3">
                                        {goal.subTasks.slice(0, 3).map(task => (
                                            <div key={task.id} className="flex items-center gap-3">
                                                <div 
                                                    onClick={() => toggleTask(goal.id, task.id)}
                                                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center cursor-pointer transition-colors ${task.isCompleted ? 'bg-accent-500 border-accent-500' : 'border-gray-300 dark:border-gray-600'}`}
                                                >
                                                    {task.isCompleted && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="4"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                                                </div>
                                                <span className={`text-sm font-medium truncate ${task.isCompleted ? 'text-gray-400 line-through' : 'text-gray-700 dark:text-gray-300'}`}>{task.text}</span>
                                            </div>
                                        ))}
                                        {goal.subTasks.length > 3 && (
                                            <p className="text-xs text-gray-400 italic text-center">+ {goal.subTasks.length - 3} more tasks</p>
                                        )}
                                        <input 
                                            type="text" 
                                            placeholder="+ Add task..." 
                                            className="w-full bg-transparent text-xs font-bold py-2 focus:outline-none focus:border-b-2 focus:border-accent-500 text-gray-500"
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    addTaskToGoal(goal.id, e.currentTarget.value);
                                                    e.currentTarget.value = '';
                                                }
                                            }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* --- ADD VISION MODAL --- */}
            {isVisionModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="glass w-full max-w-md bg-white dark:bg-[#111] p-6 rounded-3xl">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-4">Add To Board</h2>
                        {tempImage && (
                            <div className="p-2 bg-white shadow-lg rotate-2 mb-6 w-full max-w-[200px] mx-auto">
                                <img src={tempImage} className="w-full h-32 object-cover" alt="Preview" />
                            </div>
                        )}
                        <form onSubmit={handleSaveVisionItem} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Caption</label>
                                <input type="text" value={newVisionTitle} onChange={e => setNewVisionTitle(e.target.value)} className="glass-input w-full p-3 font-bold" placeholder="e.g. My Why" required />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Target Date</label>
                                <input type="date" value={newVisionDate} onChange={e => setNewVisionDate(e.target.value)} className="glass-input w-full p-3 font-bold" />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setIsVisionModalOpen(false)} className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl">Cancel</button>
                                <button type="submit" className="flex-1 py-3 font-bold bg-accent-600 text-white rounded-xl hover:bg-accent-500">Pin It</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* --- ADD GOAL MODAL --- */}
            {isGoalModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
                    <div className="glass w-full max-w-lg bg-white dark:bg-[#111] p-6 rounded-3xl">
                        <h2 className="text-2xl font-black text-gray-900 dark:text-white mb-4">New {goalCategory} Checklist</h2>
                        <form onSubmit={handleSaveGoal} className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Title</label>
                                <input type="text" value={newGoalTitle} onChange={e => setNewGoalTitle(e.target.value)} className="glass-input w-full p-3 font-bold" placeholder={`e.g. ${goalCategory} Routine`} required />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Checklist Items (One per line)</label>
                                <textarea 
                                    value={newGoalTasks} 
                                    onChange={e => setNewGoalTasks(e.target.value)} 
                                    className="glass-input w-full p-3 font-medium h-32 resize-none text-sm" 
                                    placeholder="Task 1&#10;Task 2&#10;Task 3" 
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-bold uppercase text-gray-500 mb-1">Deadline (Optional)</label>
                                <input type="date" value={newGoalDate} onChange={e => setNewGoalDate(e.target.value)} className="glass-input w-full p-3 font-bold" />
                            </div>
                            <div className="flex gap-3 pt-2">
                                <button type="button" onClick={() => setIsGoalModalOpen(false)} className="flex-1 py-3 font-bold text-gray-500 hover:bg-gray-100 dark:hover:bg-white/10 rounded-xl">Cancel</button>
                                <button type="submit" className="flex-1 py-3 font-bold bg-accent-600 text-white rounded-xl hover:bg-accent-500">Create</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GoalsPage;
