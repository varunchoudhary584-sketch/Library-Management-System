import { useRoute, useLocation } from "wouter";
import { useGetMember, useUpdateMember, useDeleteMember, useListBorrowings, getGetMemberQueryKey, getListMembersQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, Trash2, Mail, Phone, Hash, Calendar, Book, Clock } from "lucide-react";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { format } from "date-fns";

const updateMemberSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  status: z.enum(["active", "inactive"]),
});

export default function MemberDetail() {
  const [, params] = useRoute("/members/:id");
  const id = Number(params?.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: member, isLoading } = useGetMember(id, { query: { enabled: !!id } });
  const { data: borrowings, isLoading: borrowingsLoading } = useListBorrowings({ memberId: id }, { query: { enabled: !!id } });
  
  const updateMember = useUpdateMember();
  const deleteMember = useDeleteMember();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const form = useForm<z.infer<typeof updateMemberSchema>>({
    resolver: zodResolver(updateMemberSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      status: "active",
    },
  });

  useEffect(() => {
    if (member) {
      form.reset({
        name: member.name,
        email: member.email,
        phone: member.phone || "",
        status: member.status,
      });
    }
  }, [member, form]);

  function onSubmit(values: z.infer<typeof updateMemberSchema>) {
    updateMember.mutate({ id, data: { ...values, phone: values.phone || undefined } }, {
      onSuccess: (data) => {
        queryClient.setQueryData(getGetMemberQueryKey(id), data);
        setIsEditOpen(false);
      }
    });
  }

  function handleDelete() {
    deleteMember.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListMembersQueryKey() });
        setLocation("/members");
      }
    });
  }

  if (isLoading) {
    return <div className="space-y-8 animate-pulse p-4">
      <Skeleton className="h-8 w-32" />
      <Skeleton className="h-48 w-full" />
      <Skeleton className="h-64 w-full" />
    </div>;
  }

  if (!member) {
    return <div className="text-center py-20 font-serif text-xl">Member not found</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <Link href="/members" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors group">
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
        Back to Members
      </Link>

      <Card className="border-border/50 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-24 bg-primary/10"></div>
        <CardContent className="p-6 md:p-8 pt-12">
          <div className="flex flex-col md:flex-row items-start gap-6 relative z-10">
            <div className="w-24 h-24 rounded-full bg-background border-4 border-background flex items-center justify-center shrink-0 shadow-lg text-4xl font-serif font-bold text-primary">
              {member.name.charAt(0).toUpperCase()}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h1 className="text-3xl font-serif font-bold leading-tight">{member.name}</h1>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={`px-2 py-0.5 rounded-sm text-[10px] uppercase tracking-widest font-mono font-bold ${member.status === 'active' ? 'bg-primary/20 text-primary' : 'bg-muted text-muted-foreground'}`}>
                      {member.status}
                    </span>
                    <span className="text-sm text-muted-foreground font-mono">#{member.membershipNumber}</span>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="font-serif">
                        <Edit className="w-4 h-4 mr-2" /> Edit
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle className="font-serif">Edit Member</DialogTitle>
                      </DialogHeader>
                      <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                          <FormField control={form.control} name="name" render={({ field }) => (
                            <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="phone" render={({ field }) => (
                            <FormItem><FormLabel>Phone (Optional)</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                          )} />
                          <FormField control={form.control} name="status" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Status</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger><SelectValue placeholder="Select status" /></SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="active">Active</SelectItem>
                                  <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )} />
                          <Button type="submit" className="w-full" disabled={updateMember.isPending}>
                            {updateMember.isPending ? "Saving..." : "Save Changes"}
                          </Button>
                        </form>
                      </Form>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                    <DialogTrigger asChild>
                      <Button variant="destructive" size="sm">
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Delete Member</DialogTitle>
                      </DialogHeader>
                      <p>Are you sure you want to delete <strong>{member.name}</strong>? This action cannot be undone and will fail if they have active borrowings.</p>
                      <div className="flex justify-end gap-2 mt-4">
                        <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleteMember.isPending}>
                          {deleteMember.isPending ? "Deleting..." : "Delete"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-primary/50" /> {member.email}
                </div>
                {member.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-primary/50" /> {member.phone}
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-primary/50" /> Joined {format(new Date(member.joinedAt), 'MMM d, yyyy')}
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <h2 className="text-2xl font-serif font-bold">Borrowing History</h2>
        
        {borrowingsLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : borrowings?.length === 0 ? (
          <div className="text-center py-12 bg-card rounded-lg border border-dashed">
            <Book className="w-8 h-8 mx-auto text-muted-foreground mb-3 opacity-50" />
            <h3 className="text-lg font-serif">No borrowing history</h3>
            <p className="text-muted-foreground text-sm">This member hasn't borrowed any books yet.</p>
          </div>
        ) : (
          <div className="rounded-lg border bg-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-secondary/50 text-muted-foreground font-mono text-[10px] uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-3 font-medium">Book</th>
                    <th className="px-4 py-3 font-medium">Borrowed</th>
                    <th className="px-4 py-3 font-medium">Due Date</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium text-right">Returned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {borrowings?.map((b) => (
                    <tr key={b.id} className="hover:bg-muted/50 transition-colors">
                      <td className="px-4 py-3">
                        <Link href={`/books/${b.bookId}`} className="font-medium hover:text-primary transition-colors flex flex-col">
                          <span>{b.bookTitle}</span>
                          <span className="text-xs text-muted-foreground font-normal">{b.bookAuthor}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {format(new Date(b.borrowedAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        {format(new Date(b.dueAt), 'MMM d, yyyy')}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] uppercase font-mono tracking-wider font-semibold
                          ${b.status === 'borrowed' ? 'bg-primary/10 text-primary' : 
                            b.status === 'overdue' ? 'bg-destructive/10 text-destructive' : 
                            'bg-muted text-muted-foreground'}`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground whitespace-nowrap">
                        {b.returnedAt ? format(new Date(b.returnedAt), 'MMM d, yyyy') : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
