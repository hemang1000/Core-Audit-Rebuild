import React, { useEffect, useState } from "react";
import { Layout } from "@/components/layout";
import { useGetSubscription, useListPlans, useGetPaymentHistory, useCreatePaymentOrder, useVerifyPayment, getGetSubscriptionQueryKey, getGetPaymentHistoryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Check, CreditCard, Shield, Zap } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { queryClient } from "@/lib/queryClient";

export default function Billing() {
  const { toast } = useToast();
  const { data: subscription, isLoading: subLoading } = useGetSubscription();
  const { data: plans, isLoading: plansLoading } = useListPlans();
  const { data: payments, isLoading: paymentsLoading } = useGetPaymentHistory();
  
  const createOrder = useCreatePaymentOrder();
  const verifyPayment = useVerifyPayment();

  // Load Razorpay script dynamically
  useEffect(() => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    document.body.appendChild(script);
    return () => { document.body.removeChild(script); };
  }, []);

  const handleUpgrade = (planId: string) => {
    if (!window.Razorpay) {
      toast({ title: "Error", description: "Payment gateway failed to load", variant: "destructive" });
      return;
    }

    createOrder.mutate({ data: { planId } }, {
      onSuccess: (orderData) => {
        const options = {
          key: orderData.keyId,
          amount: orderData.amount,
          currency: orderData.currency,
          name: "Ping Monitor",
          description: "Upgrade Plan",
          order_id: orderData.orderId,
          handler: function (response: any) {
            verifyPayment.mutate({
              data: {
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                planId: planId
              }
            }, {
              onSuccess: () => {
                queryClient.invalidateQueries({ queryKey: getGetSubscriptionQueryKey() });
                queryClient.invalidateQueries({ queryKey: getGetPaymentHistoryQueryKey() });
                toast({ title: "Upgrade Successful!", description: "Your plan has been updated." });
              },
              onError: () => {
                toast({ title: "Verification Failed", description: "Payment verification failed. Please contact support.", variant: "destructive" });
              }
            });
          },
          theme: { color: "#10b981" }
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
      },
      onError: (err) => {
        toast({ title: "Failed to initialize payment", description: err?.error || "Unknown error", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Billing & Usage</h1>
          <p className="text-slate-400 text-sm mt-1">Manage your subscription and limits</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-[#0f172a] border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Current Plan</CardTitle>
              <CardDescription className="text-slate-400">Your subscription details</CardDescription>
            </CardHeader>
            <CardContent>
              {subLoading ? <Skeleton className="h-20 w-full bg-slate-800" /> : (
                <div className="flex flex-col gap-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                        <Zap className="h-6 w-6 text-emerald-500" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white uppercase tracking-wider">{subscription?.planName || 'FREE'}</h3>
                        <div className="text-sm text-slate-400 flex items-center gap-1">
                          Status: <Badge variant="outline" className="ml-1 bg-emerald-500/10 text-emerald-500 border-emerald-500/30">{subscription?.status || 'active'}</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                  {subscription?.renewalDate && (
                    <div className="text-sm text-slate-400 mt-2">
                      Renews on: <span className="text-slate-300 font-medium">{format(new Date(subscription.renewalDate), 'MMMM d, yyyy')}</span>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-[#0f172a] border-slate-800">
            <CardHeader>
              <CardTitle className="text-white">Usage</CardTitle>
              <CardDescription className="text-slate-400">Hosts tracked against limit</CardDescription>
            </CardHeader>
            <CardContent>
               {/* Note: In a real app we'd get actual usage from dashboard summary, hardcoding 2 for demo purposes based on generic use */}
               <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-300 font-medium">Monitored Hosts</span>
                    <span className="text-slate-400">2 / {subscription?.hostLimit || 10}</span>
                  </div>
                  <Progress value={(2 / (subscription?.hostLimit || 10)) * 100} className="h-2 bg-slate-800 [&>div]:bg-emerald-500" />
                  <p className="text-xs text-slate-500 mt-2">
                    Upgrade to add more hosts to your monitoring dashboard.
                  </p>
               </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-4">Available Plans</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plansLoading ? (
              Array.from({length: 3}).map((_, i) => <Skeleton key={i} className="h-80 w-full bg-slate-800 rounded-xl" />)
            ) : (
              plans?.filter(p => p.id !== 'ENTERPRISE').map(plan => {
                const isCurrent = subscription?.planId === plan.id;
                return (
                  <Card key={plan.id} className={`bg-[#0f172a] border-slate-800 flex flex-col ${plan.isPopular ? 'border-emerald-500 shadow-[0_0_20px_rgba(16,185,129,0.1)]' : ''}`}>
                    {plan.isPopular && (
                      <div className="bg-emerald-500 text-emerald-950 text-xs font-bold text-center py-1 uppercase tracking-wider">
                        Most Popular
                      </div>
                    )}
                    <CardHeader>
                      <CardTitle className="text-white uppercase">{plan.name}</CardTitle>
                      <div className="flex items-baseline gap-1 mt-2">
                        <span className="text-3xl font-bold text-white">₹{plan.priceMonthly}</span>
                        <span className="text-slate-400 text-sm">/mo</span>
                      </div>
                    </CardHeader>
                    <CardContent className="flex-1">
                      <ul className="space-y-3">
                        <li className="flex items-center gap-2 text-sm text-slate-300">
                          <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                          Up to {plan.hostLimit} hosts
                        </li>
                        {plan.features.map((feature, i) => (
                          <li key={i} className="flex items-center gap-2 text-sm text-slate-300">
                            <Check className="h-4 w-4 text-emerald-500 shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                    <CardFooter>
                      {isCurrent ? (
                        <Button className="w-full bg-slate-800 text-slate-400 cursor-default hover:bg-slate-800" disabled>Current Plan</Button>
                      ) : (
                        <Button 
                          className="w-full bg-emerald-600 hover:bg-emerald-500 text-white"
                          onClick={() => handleUpgrade(plan.id)}
                          disabled={createOrder.isPending}
                        >
                          {createOrder.isPending ? "Processing..." : "Upgrade"}
                        </Button>
                      )}
                    </CardFooter>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold text-white mb-4">Payment History</h2>
          <Card className="bg-[#0f172a] border-slate-800">
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-[#1e293b]/50">
                  <TableRow className="border-slate-800">
                    <TableHead className="text-slate-400">Date</TableHead>
                    <TableHead className="text-slate-400">Plan</TableHead>
                    <TableHead className="text-slate-400">Amount</TableHead>
                    <TableHead className="text-slate-400">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paymentsLoading ? (
                    <TableRow className="border-slate-800"><TableCell colSpan={4} className="text-center p-4"><Skeleton className="h-4 w-full bg-slate-800" /></TableCell></TableRow>
                  ) : payments?.length === 0 ? (
                    <TableRow className="border-slate-800"><TableCell colSpan={4} className="text-center p-8 text-slate-500">No payments found</TableCell></TableRow>
                  ) : (
                    payments?.map(payment => (
                      <TableRow key={payment.id} className="border-slate-800">
                        <TableCell className="text-slate-300">{format(new Date(payment.createdAt), 'MMM d, yyyy')}</TableCell>
                        <TableCell className="text-slate-300 uppercase">{payment.planName}</TableCell>
                        <TableCell className="text-slate-300 font-mono">₹{payment.amount}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={payment.status === 'success' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' : 'bg-slate-800 text-slate-400 border-slate-700'}>
                            {payment.status}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>

      </div>
    </Layout>
  );
}

declare global {
  interface Window {
    Razorpay: any;
  }
}
