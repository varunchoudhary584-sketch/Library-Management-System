import { useState } from "react";
import { Link } from "wouter";
import { useListBooks, useCreateBook, getListBooksQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Plus, Book as BookIcon, SlidersHorizontal } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";

const createBookSchema = z.object({
  title: z.string().min(1, "Title is required"),
  author: z.string().min(1, "Author is required"),
  isbn: z.string().min(1, "ISBN is required"),
  genre: z.string().min(1, "Genre is required"),
  publishedYear: z.coerce.number().min(1000).max(9999),
  totalCopies: z.coerce.number().min(1),
  description: z.string().optional(),
  coverUrl: z.string().url().optional().or(z.literal("")),
});

const GENRES = ["Classic Fiction", "Literary Fiction", "Dystopian Fiction", "Science Fiction", "Fantasy", "Mystery", "Romance", "Non-Fiction", "Self-Help", "Biography", "History", "Science"];

export default function Books() {
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState<string>("all");
  const [available, setAvailable] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: books, isLoading } = useListBooks({
    search: search || undefined,
    genre: genre !== "all" ? genre : undefined,
    available: available || undefined,
  });

  const queryClient = useQueryClient();
  const createBook = useCreateBook();

  const form = useForm<z.infer<typeof createBookSchema>>({
    resolver: zodResolver(createBookSchema),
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

  function onSubmit(values: z.infer<typeof createBookSchema>) {
    createBook.mutate(
      { data: { ...values, coverUrl: values.coverUrl || undefined } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBooksQueryKey() });
          setIsDialogOpen(false);
          form.reset();
        },
      }
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Book Catalog</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isLoading ? "Loading..." : `${books?.length ?? 0} book${books?.length !== 1 ? "s" : ""} in collection`}
          </p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2 shrink-0">
              <Plus className="w-4 h-4" /> Add Book
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Add New Book</DialogTitle>
              <DialogDescription>Fill in the book details to add it to the catalog.</DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="title" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Title</FormLabel>
                      <FormControl><Input placeholder="Book title" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="author" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Author</FormLabel>
                      <FormControl><Input placeholder="Author name" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="isbn" render={({ field }) => (
                    <FormItem>
                      <FormLabel>ISBN</FormLabel>
                      <FormControl><Input placeholder="978-..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="genre" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Genre</FormLabel>
                      <FormControl><Input placeholder="Genre" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="publishedYear" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Published Year</FormLabel>
                      <FormControl><Input type="number" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="totalCopies" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Copies</FormLabel>
                      <FormControl><Input type="number" min={1} {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="coverUrl" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Cover URL <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                      <FormControl><Input {...field} placeholder="https://..." /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem className="col-span-2">
                      <FormLabel>Description <span className="text-muted-foreground font-normal">(optional)</span></FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full" disabled={createBook.isPending}>
                  {createBook.isPending ? "Adding..." : "Add Book"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by title, author, or ISBN..."
            className="pl-9 bg-white shadow-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 items-center shrink-0">
          <SlidersHorizontal className="w-4 h-4 text-muted-foreground" />
          <Select value={genre} onValueChange={setGenre}>
            <SelectTrigger className="w-[160px] bg-white shadow-sm">
              <SelectValue placeholder="All Genres" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genres</SelectItem>
              {GENRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="flex items-center gap-2 bg-white border rounded-lg px-3 h-9 shadow-sm">
            <Checkbox
              id="available"
              checked={available}
              onCheckedChange={(checked) => setAvailable(checked === true)}
            />
            <label htmlFor="available" className="text-sm font-medium cursor-pointer whitespace-nowrap">
              Available only
            </label>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Card key={i} className="h-[300px] animate-pulse bg-muted border-0" />
          ))}
        </div>
      ) : books?.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-xl border border-dashed">
          <BookIcon className="w-10 h-10 mx-auto text-muted-foreground/30 mb-4" />
          <h3 className="text-base font-semibold">No books found</h3>
          <p className="text-muted-foreground text-sm mt-1">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {books?.map((book) => (
            <Link key={book.id} href={`/books/${book.id}`}>
              <Card className="h-full overflow-hidden cursor-pointer group flex flex-col shadow-sm hover:shadow-md transition-all border hover:border-primary/20">
                <div className="h-44 bg-muted relative overflow-hidden flex items-center justify-center shrink-0">
                  {book.coverUrl ? (
                    <img
                      src={book.coverUrl}
                      alt={book.title}
                      className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200">
                      <BookIcon className="w-10 h-10 text-slate-300" />
                    </div>
                  )}
                  <div className="absolute top-2.5 right-2.5">
                    <span
                      className={`text-[10px] px-2 py-1 rounded-md font-semibold shadow-sm tracking-wide
                      ${book.availableCopies > 0
                          ? "bg-emerald-600 text-white"
                          : "bg-red-600 text-white"
                        }`}
                    >
                      {book.availableCopies}/{book.totalCopies} avail
                    </span>
                  </div>
                </div>
                <CardContent className="p-4 flex flex-col flex-1">
                  <div className="flex-1">
                    <h3 className="font-semibold text-sm leading-snug group-hover:text-primary transition-colors line-clamp-2">{book.title}</h3>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{book.author}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <Badge variant="secondary" className="text-[10px] font-normal">{book.genre}</Badge>
                    <span className="text-xs text-muted-foreground">{book.publishedYear}</span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
