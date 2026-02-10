
import { supabase } from './supabaseClient';
import { Transaction, TransactionType, CategoryData } from '../types';

// Storage keys for offline fallback or caching if needed, but we focus on Supabase now
const USER_ID_KEY = 'ledger_user_id';

// Helper to get current user ID (or handle auth if you implemented auth)
// For this simple version, we might rely on the user being logged in or anonymous auth
// But RLS requires a user. 
// If the app doesn't have auth UI yet, we might need to implement a simple anonymous sign-in or just use the client.
// However, the schema uses `auth.uid()`.
// For a quick start without a full auth UI, we can sign in anonymously if Supabase project allows it, 
// OR we can just assume the user will sign in/up. 
// Given the request didn't mention Auth UI, I'll add a simple signInAnonymously helper.

export const signIn = async () => {
    // Check if session exists
    const { data } = await supabase.auth.getSession();
    if (!data.session) {
        // Simple anonymous sign in for now to make RLS work
        // Note: You must enable Anonymous Sign-ins in Supabase Auth settings
        const { error } = await supabase.auth.signInAnonymously();
        if (error) {
            console.error('Error signing in:', error);
        }
    }
};

// ... Wait, standard Supabase projects don't enable Anon by default and it might be better to just ask user to sign up.
// But for a smooth migration of a previously local-only app, auto-login is best.
// I will assume I should implement a basic Data Service that tries to use Supabase.

export const fetchTransactions = async (): Promise<Transaction[]> => {
    const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('date', { ascending: false });

    if (error) {
        console.error('Error fetching transactions:', error);
        return [];
    }

    return data.map((t: any) => ({
        id: t.id,
        type: t.type as TransactionType,
        amount: Number(t.amount),
        currency: t.currency,
        category: t.category,
        date: t.date,
        description: t.description || ''
    }));
};

export const addTransaction = async (transaction: Omit<Transaction, 'id'>) => {
    // We don't need to generate ID, let DB do it, but Type expects it. 
    // If we want optimistic UI, we can generate it.
    // The previous app generated UUIDs.

    const { data, error } = await supabase
        .from('transactions')
        .insert({
            amount: transaction.amount,
            currency: transaction.currency,
            category: transaction.category,
            date: transaction.date,
            description: transaction.description,
            type: transaction.type
        })
        .select()
        .single();

    if (error) {
        console.error('Error adding transaction:', error);
        throw error;
    }
    return data;
};

// Start with standard categories if empty
const DEFAULT_EXPENSE_CATEGORIES = ['飲食', '交通', '購物', '娛樂', '居住', '醫療', '教育', '其它'];
const DEFAULT_INCOME_CATEGORIES = ['薪水', '獎金', '投資', '零用', '其它'];

export const fetchCategories = async (type: 'expense' | 'income'): Promise<string[]> => {
    const { data, error } = await supabase
        .from('categories')
        .select('name')
        .eq('type', type);

    if (error) {
        console.error(`Error fetching ${type} categories:`, error);
        return type === 'expense' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES;
    }

    if (data.length === 0) {
        return type === 'expense' ? DEFAULT_EXPENSE_CATEGORIES : DEFAULT_INCOME_CATEGORIES;
    }

    // Merge defaults if specific user didn't have them? 
    // Or just return what's in DB. 
    // If DB is empty for this user, we might want to initialize it.
    return data.map(d => d.name);
};

export const addCategory = async (name: string, type: 'expense' | 'income') => {
    const { error } = await supabase
        .from('categories')
        .insert({ name, type });

    if (error) {
        console.error('Error adding category:', error);
        throw error;
    }
};

export const fetchBudget = async (month: string): Promise<number> => {
    const { data, error } = await supabase
        .from('budget')
        .select('amount')
        .eq('month', month)
        .single();

    if (error) return 20000; // Default
    return data ? Number(data.amount) : 20000;
};

export const updateBudget = async (amount: number, month: string) => {
    const { error } = await supabase
        .from('budget')
        .upsert({ amount, month }, { onConflict: 'user_id, month' });

    if (error) {
        console.error('Error updating budget:', error);
        throw error;
    }
};

export const fetchMonthlyStats = async (year: number, month: number) => {
    // Month is 0-indexed in JS, but let's store/query carefully.
    // Date filtering in Supabase

    // Start of month
    const startObj = new Date(year, month, 1);
    const startStr = startObj.toISOString().split('T')[0];

    // End of month
    const endObj = new Date(year, month + 1, 0);
    const endStr = endObj.toISOString().split('T')[0];

    const { data: transactions, error } = await supabase
        .from('transactions')
        .select('*')
        .gte('date', startStr)
        .lte('date', endStr);

    if (error) {
        console.error('Error stats:', error);
        return { income: 0, expense: 0, balance: 0, transactions: [] };
    }

    const income = transactions
        .filter((t: any) => t.type === TransactionType.INCOME)
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

    const expense = transactions
        .filter((t: any) => t.type === TransactionType.EXPENSE)
        .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

    // Map to domain Transaction
    const mappedTransactions: Transaction[] = transactions.map((t: any) => ({
        id: t.id,
        type: t.type as TransactionType,
        amount: Number(t.amount),
        currency: t.currency,
        category: t.category,
        date: t.date,
        description: t.description || ''
    }));

    return { income, expense, balance: income - expense, transactions: mappedTransactions };
};
