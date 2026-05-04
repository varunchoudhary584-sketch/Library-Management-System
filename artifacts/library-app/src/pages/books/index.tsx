import { useState } from "react";
import { Link } from "wouter";
import { useListBooks, useCreateBook, getListBooksQueryKey } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent } from "@/components/ui/card";
import { Search, Plus, Book as BookIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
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

export default function Books() {
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState<string>("all");
  const [available, setAvailable] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const { data: books, isLoading } = useListBooks({ 
    search: search || undefined, 
    genre: genre !== "all" ? genre : undefined, 
    available: available || undefined 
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
    createBook.mutate({ data: { ...values, coverUrl: values.coverUrl || undefined } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBooksQueryKey() });
        setIsDialogOpen(false);
        form.reset();
      }
    });
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-serif font-bold tracking-tight">Catalog</h1>
          <p className="text-muted-foreground mt-1">Manage the library's collection.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0 gap-2 font-serif">
              <Plus className="w-4 h-4" /> Add Book
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif">Add New Book</DialogTitle>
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
                <Button type="submit" className="w-full" disabled={createBook.isPending}>
                  {createBook.isPending ? "Saving..." : "Save Book"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="bg-card/50">
        <CardContent className="p-4 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search by title, author, or ISBN..." 
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-4 items-center shrink-0">
            <Select value={genre} onValueChange={setGenre}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Genre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Genres</SelectItem>
                <SelectItem value="Fiction">Fiction</SelectItem>
                <SelectItem value="Non-Fiction">Non-Fiction</SelectItem>
                <SelectItem value="Science">Science</SelectItem>
                <SelectItem value="History">History</SelectItem>
                <SelectItem value="Fantasy">Fantasy</SelectItem>
                <SelectItem value="Mystery">Mystery</SelectItem>
                <SelectItem value="Biography">Biography</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="available" 
                checked={available}
                onCheckedChange={(checked) => setAvailable(checked === true)}
              />
              <label htmlFor="available" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                Available Only
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1,2,3,4,5,6,7,8].map(i => (
            <Card key={i} className="h-[300px] animate-pulse bg-muted" />
          ))}
        </div>
      ) : books?.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-lg border border-dashed">
          <BookIcon className="w-10 h-10 mx-auto text-muted-foreground mb-4 opacity-50" />
          <h3 className="text-lg font-serif font-medium">No books found</h3>
          <p className="text-muted-foreground text-sm mt-1">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {books?.map((book) => (
            <Link key={book.id} href={`/books/${book.id}`}>
              <Card className="h-full overflow-hidden hover-elevate transition-all cursor-pointer group flex flex-col border-border/50 hover:border-primary/30">
                <div className="h-48 bg-secondary/50 relative overflow-hidden flex items-center justify-center shrink-0">
                  {book.coverUrl ? (
                    <img src={book.coverUrl} alt={book.title} className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <BookIcon className="w-12 h-12 text-muted-foreground/30" />
                  )}
                  <div className="absolute top-2 right-2">
                    <span className={`text-[10px] px-2 py-1 rounded-sm font-mono tracking-wider font-semibold shadow-sm ${book.availableCopies > 0 ? 'bg-primary text-primary-foreground' : 'bg-destructive text-destructive-foreground'}`}>
                      {book.availableCopies} / {book.totalCopies} AVAIL
                    </span>
                  </div>
                </div>
                <CardContent className="p-4 flex flex-col flex-1">
                  <div className="flex-1">
                    <h3 className="font-serif font-bold leading-tight group-hover:text-primary transition-colors line-clamp-2" title={book.title}>{book.title}</h3>
                    <p className="text-sm text-muted-foreground mt-1 line-clamp-1" title={book.author}>{book.author}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="bg-secondary px-2 py-0.5 rounded-sm">{book.genre}</span>
                    <span>{book.publishedYear}</span>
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
