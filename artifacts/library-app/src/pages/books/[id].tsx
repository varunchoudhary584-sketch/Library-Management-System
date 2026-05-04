import { useRoute, useLocation } from "wouter";
import { useGetBook, useUpdateBook, useDeleteBook, getGetBookQueryKey, getListBooksQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Edit, Trash2, BookOpen, Hash, Calendar, Layers, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { format } from "date-fns";

const updateBookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  isbn: z.string().min(1, "ISBN is required"),
  genre: z.string().min(1, "Genre is required"),
  publishedYear: z.coerce.number().min(1000).max(9999),
  totalCopies: z.coerce.number().min(1),
  description: z.string().optional(),
  coverUrl: z.string().url().optional().or(z.literal("")),
});

export default function BookDetail() {
  const [, params] = useRoute("/books/:id");
  const id = Number(params?.id);
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: book, isLoading } = useGetBook(id, { query: { enabled: !!id } });
  const updateBook = useUpdateBook();
  const deleteBook = useDeleteBook();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const form = useForm<z.infer<typeof updateBookSchema>>({
    resolver: zodResolver(updateBookSchema),
    defaultValues: {
      title: "",
      author: "",
      isbn: "",
      genre: "",
      publishedYear: new Date().getFullYear(),
      totalCopies: 1,
      description: "",
      coverUrl: "",
    },
  });

  useEffect(() => {
    if (book) {
      form.reset({
        title: book.title,
        author: book.author,
        isbn: book.isbn,
        genre: book.genre,
        publishedYear: book.publishedYear,
        totalCopies: book.totalCopies,
        description: book.description || "",
        coverUrl: book.coverUrl || "",
      });
    }
  }, [book, form]);

  function onSubmit(values: z.infer<typeof updateBookSchema>) {
    updateBook.mutate({ id, data: { ...values, coverUrl: values.coverUrl || undefined } }, {
      onSuccess: (data) => {
        queryClient.setQueryData(getGetBookQueryKey(id), data);
        setIsEditOpen(false);
      }
    });
  }

  function handleDelete() {
    deleteBook.mutate({ id }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBooksQueryKey() });
        setLocation("/books");
      }
    });
  }

  if (isLoading) {
    return <div className="space-y-8 animate-pulse p-4">
      <Skeleton className="h-8 w-32" />
      <div className="flex flex-col md:flex-row gap-8">
        <Skeleton className="h-96 w-full md:w-64 shrink-0" />
        <div className="space-y-4 w-full">
          <Skeleton className="h-10 w-3/4" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>;
  }

  if (!book) {
    return <div className="text-center py-20 font-serif text-xl">Book not found</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      <Link href="/books" className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground transition-colors group">
        <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" />
        Back to Catalog
      </Link>

      <div className="flex flex-col md:flex-row gap-8 items-start">
        <div className="w-full md:w-72 shrink-0 space-y-4">
          <div className="aspect-[2/3] bg-secondary rounded-lg overflow-hidden border shadow-xl relative">
            {book.coverUrl ? (
              <img src={book.coverUrl} alt={book.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center opacity-20">
                <BookOpen className="w-16 h-16 mb-2" />
                <span className="font-serif">No Cover</span>
              </div>
            )}
            <div className="absolute top-4 right-4 flex gap-2">
              <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
                <DialogTrigger asChild>
                  <Button size="icon" variant="secondary" className="h-8 w-8 rounded-full shadow-md">
                    <Edit className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle className="font-serif">Edit Book</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                      <FormField control={form.control} name="title" render={({ field }) => (
                        <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="author" render={({ field }) => (
                        <FormItem><FormLabel>Author</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="isbn" render={({ field }) => (
                          <FormItem><FormLabel>ISBN</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="genre" render={({ field }) => (
                          <FormItem><FormLabel>Genre</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <FormField control={form.control} name="publishedYear" render={({ field }) => (
                          <FormItem><FormLabel>Published Year</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                        <FormField control={form.control} name="totalCopies" render={({ field }) => (
                          <FormItem><FormLabel>Total Copies</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                        )} />
                      </div>
                      <FormField control={form.control} name="coverUrl" render={({ field }) => (
                        <FormItem><FormLabel>Cover URL</FormLabel><FormControl><Input {...field} placeholder="https://..." /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="description" render={({ field }) => (
                        <FormItem><FormLabel>Description</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <Button type="submit" className="w-full" disabled={updateBook.isPending}>
                        {updateBook.isPending ? "Saving..." : "Save Changes"}
                      </Button>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>

              <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
                <DialogTrigger asChild>
                  <Button size="icon" variant="destructive" className="h-8 w-8 rounded-full shadow-md">
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Delete Book</DialogTitle>
                  </DialogHeader>
                  <p>Are you sure you want to delete <strong>{book.title}</strong>? This action cannot be undone.</p>
                  <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => setIsDeleteOpen(false)}>Cancel</Button>
                    <Button variant="destructive" onClick={handleDelete} disabled={deleteBook.isPending}>
                      {deleteBook.isPending ? "Deleting..." : "Delete"}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="bg-card p-3 rounded-lg border flex flex-col gap-1 items-center justify-center text-center">
              <span className="text-muted-foreground text-xs uppercase tracking-wider font-mono">Available</span>
              <span className="text-xl font-serif font-bold text-primary">{book.availableCopies}</span>
            </div>
            <div className="bg-card p-3 rounded-lg border flex flex-col gap-1 items-center justify-center text-center">
              <span className="text-muted-foreground text-xs uppercase tracking-wider font-mono">Total</span>
              <span className="text-xl font-serif font-bold">{book.totalCopies}</span>
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-4xl font-serif font-bold leading-tight">{book.title}</h1>
            <p className="text-xl text-muted-foreground mt-2 font-serif italic">{book.author}</p>
          </div>

          <div className="flex flex-wrap gap-4 text-sm bg-card p-4 rounded-lg border border-border/50 shadow-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <Hash className="w-4 h-4" /> <span>{book.isbn}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Layers className="w-4 h-4" /> <span>{book.genre}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="w-4 h-4" /> <span>Published {book.publishedYear}</span>
            </div>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4" /> <span>Added {format(new Date(book.createdAt), 'MMM yyyy')}</span>
            </div>
          </div>

          {book.description && (
            <div className="prose prose-slate dark:prose-invert max-w-none text-muted-foreground leading-relaxed">
              <p>{book.description}</p>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
