'use client';

import { Card, CardContent } from '@/components/ui/card';
import { AiAssistantChat } from '@/app/dashboard/ai-assistant-chat';
import { AuthContext } from '@/context/auth-context';
import { db } from '@/lib/firebase/config';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { useState, useEffect, useContext } from 'react';
import type { Document } from '@/app/dashboard/documentos/page';
import type { Expense } from '@/app/dashboard/gastos/page';

export function TaxAdvisorAiView() {
  const { user } = useContext(AuthContext);
  const [fiscalContext, setFiscalContext] = useState({
    income: 0,
    expenses: 0,
    ivaDevengado: 0,
    ivaSoportado: 0,
    netProfit: 0,
    invoiceCount: 0,
    expenseCount: 0,
    incomeTotal: 0,
    expensesTotal: 0,
    ivaDevengadoTotal: 0,
    ivaSoportadoTotal: 0,
    netProfitTotal: 0,
    invoiceCountTotal: 0,
    expenseCountTotal: 0,
    regime: 'Estimación Directa'
  });

  useEffect(() => {
    if (!user) return;

    // Variables para almacenar los valores acumulados
    let currentIncome = 0;
    let currentIvaDevengado = 0;
    let currentExpenses = 0;
    let currentIvaSoportado = 0;
    let currentInvoiceCount = 0;
    let currentExpenseCount = 0;

    const invoicesQuery = query(collection(db, 'invoices'), where('ownerId', '==', user.uid));
    const expensesQuery = query(collection(db, 'expenses'), where('ownerId', '==', user.uid));

    const unsubscribeInvoices = onSnapshot(invoicesQuery, (invoicesSnapshot) => {
      const allInvoices = invoicesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), fechaEmision: (doc.data().fechaEmision as any)?.toDate() || new Date() }) as Document);

      // Filtrar por año 2025 (ajustar según sea necesario)
      const invoices2025 = allInvoices.filter(inv => inv.fechaEmision.getFullYear() === 2025);

      // Calcular ingresos totales y IVA devengado para 2025
      currentIncome = invoices2025.reduce((sum, inv) => sum + inv.subtotal, 0);
      currentIvaDevengado = invoices2025.reduce((sum, inv) => sum + inv.impuestos, 0);
      currentInvoiceCount = invoices2025.length;

      // También mantener el total acumulado
      const totalInvoices = allInvoices.length;
      const totalIncome = allInvoices.reduce((sum, inv) => sum + inv.subtotal, 0);
      const totalIvaDevengado = allInvoices.reduce((sum, inv) => sum + inv.impuestos, 0);

      // Actualizar el contexto fiscal completo con todos los valores actuales
      setFiscalContext(prev => ({
        ...prev,
        income: currentIncome,
        incomeTotal: totalIncome, // Total acumulado
        ivaDevengado: currentIvaDevengado,
        ivaDevengadoTotal: totalIvaDevengado, // Total acumulado
        invoiceCount: currentInvoiceCount,
        invoiceCountTotal: totalInvoices // Total acumulado
      }));
    });

    const unsubscribeExpenses = onSnapshot(expensesQuery, (expensesSnapshot) => {
      const allExpenses = expensesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data(), fecha: (doc.data().fecha as any)?.toDate() || new Date() }) as Expense);

      // Filtrar por año 2025 (ajustar según sea necesario)
      const expenses2025 = allExpenses.filter(exp => exp.fecha.getFullYear() === 2025);

      // Calcular gastos totales y IVA soportado para 2025
      currentExpenses = expenses2025.reduce((sum, exp) => sum + exp.importe, 0);
      currentIvaSoportado = expenses2025.reduce((sum, exp) => sum + (exp.impuestos || 0), 0);
      currentExpenseCount = expenses2025.length;
      const netProfit = currentIncome - currentExpenses; // Usar el currentIncome actual

      // También mantener el total acumulado
      const totalExpenses = allExpenses.reduce((sum, exp) => sum + exp.importe, 0);
      const totalIvaSoportado = allExpenses.reduce((sum, exp) => sum + (exp.impuestos || 0), 0);
      const totalExpenseCount = allExpenses.length;
      // Para el totalNetProfit necesitamos acceder al totalIncome del estado actual
      const currentTotalIncome = fiscalContext.incomeTotal || 0; // Usar el valor del estado actual
      const totalNetProfit = currentTotalIncome - totalExpenses;

      // Actualizar el contexto fiscal completo con todos los valores actuales
      setFiscalContext(prev => ({
        ...prev,
        expenses: currentExpenses,
        expensesTotal: totalExpenses, // Total acumulado
        ivaSoportado: currentIvaSoportado,
        ivaSoportadoTotal: totalIvaSoportado, // Total acumulado
        netProfit: netProfit,
        netProfitTotal: totalNetProfit, // Total acumulado
        expenseCount: currentExpenseCount,
        expenseCountTotal: totalExpenseCount // Total acumulado
      }));
    });

    return () => {
      unsubscribeInvoices();
      unsubscribeExpenses();
    };
  }, [user]);

  return (
    <Card className="h-full flex flex-col shadow-sm">
      <CardContent className="p-0 flex-1 flex flex-col">
        <div className="h-full flex flex-col">
          <AiAssistantChat fiscalContext={fiscalContext} />
        </div>
      </CardContent>
    </Card>
  );
}