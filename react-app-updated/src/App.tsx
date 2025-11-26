// Multi-assignee story creation form with dynamic stories
"use client";

import "./index.css";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useFieldArray } from "react-hook-form";
import { z } from "zod";
import { useState, useEffect } from "react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  StoryTitleTextarea,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash, Trash2, User, FileText } from "lucide-react";
import { indigo, blue, sky, gray, cyan, red } from "@radix-ui/colors";

import * as ScrollArea from "@radix-ui/react-scroll-area";

// Individual story schema
const storySchema = z.object({
  title: z
    .string()
    .min(1, "Story title is required")
    .min(3, "Story title must be at least 3 characters"),
  parentStory: z.string().optional(),
  label: z.string().optional(),
  sprint: z.string().optional(),
});

// Assignee with stories schema
const assigneeSchema = z.object({
  email: z
    .string()
    .min(1, "Assignee email is required")
    .email("Please enter a valid email address"),
  stories: z
    .array(storySchema)
    .min(1, "At least one story is required per assignee"),
});

// Main form schema
const formSchema = z.object({
  assignees: z
    .array(assigneeSchema)
    .min(1, "At least one assignee is required"),
});

function App() {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      assignees: [
        {
          email: "",
          stories: [
            {
              title: "",
              parentStory: "",
              label: "",
              sprint: "",
            },
          ],
        },
      ],
    },
  });

  const {
    fields: assigneeFields,
    append: appendAssignee,
    remove: removeAssignee,
  } = useFieldArray({
    control: form.control,
    name: "assignees",
  });

  const addNewAssignee = () => {
    appendAssignee({
      email: "",
      stories: [
        {
          title: "",
          parentStory: undefined,
          label: undefined,
          sprint: undefined,
        },
      ],
    });
  };

  const removeAssigneeHandler = (assigneeIndex: number) => {
    if (assigneeFields.length > 1) {
      removeAssignee(assigneeIndex);
    }
  };

  const [messages, setMessages] = useState<string[]>([]);
  useEffect(() => {
    if (messages.length > 0) {
      const timer = setTimeout(() => {
        setMessages([]);
      }, 5000); // Hide messages after 5 seconds

      return () => clearTimeout(timer); // Cleanup on unmount or update
    }
  }, [messages]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!values.assignees.length || values.assignees.some((a) => !a.email)) {
      console.error("Please add at least one assignee with a valid email.");
      return;
    }

    setIsSubmitting(true); // Disable button

    const allStories = values.assignees.flatMap((assignee) =>
      assignee.stories.map((story) => {
        const storyPayload: Record<string, any> = {
          summary: story.title,
          assignee_email: assignee.email,
        };

        if (story.parentStory && story.parentStory !== "none") {
          storyPayload.parent = story.parentStory;
        }

        if (story.label && story.label !== "none") {
          storyPayload.labels = story.label;
        }

        if (story.sprint && story.sprint !== "none") {
          storyPayload.sprint = story.sprint;
        }

        return storyPayload;
      })
    );

    try {
      for (const story of allStories) {
        const response = await fetch(
          "http://localhost:8001/create-jira-story",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(story),
          }
        );

        const result = await response.json();

        if (result.status === "success") {
          setMessages((prev) => [
            ...prev,
            `✅ Stories created successfully.`,
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            `❌ Failed to create story.`,
          ]);
        }
      }
//       for (const story of allStories) {
//   const response = await fetch(
//     "http://localhost:8001/agent/jira_executor_agent/tool/createJiraStoryAndNotify",
//     {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({ tool_args: story }),
//     }
//   );

//   const result = await response.json();

//   if (result.status === "success") {
//     setMessages((prev) => [...prev, `✅ Story created successfully.`]);
//   } else {
//     setMessages((prev) => [...prev, `❌ Failed to create story.`]);
//   }
// }
      form.reset(); // Clear form fields after success
    } catch (error) {
      console.error("Error uploading stories:", error);
    } finally {
      setIsSubmitting(false); // Re-enable button
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50 p-5 flex items-center justify-center ">
      <div className=" p-2 max-w-5xl  ">
        <Card
          className="rounded-lg shadow-md border bg-blueDark border-gray-200 shadow-lg "
          style={{ backgroundColor: cyan.cyan7 }}
        >
          <CardHeader>
            <CardTitle className="text-3xl font-bold flex items-center gap-3 text-black pt-3">
              <FileText className="h-10 w-10" />
              Create Stories for Multiple Assignees
            </CardTitle>
          </CardHeader>

          <CardContent>
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-8 p-5"
                style={{ backgroundColor: cyan.cyan7 }}
              >
                {assigneeFields.map((assignee, assigneeIndex) => (
                  <AssigneeSection
                    key={assignee.id}
                    assigneeIndex={assigneeIndex}
                    form={form}
                    onRemove={() => removeAssigneeHandler(assigneeIndex)}
                    canRemove={assigneeFields.length > 1}
                  />
                ))}

                {/* Add Another Assignee Button */}
                <div className="flex justify-center pt-5 px-5 text-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={addNewAssignee}
                    className="flex items-center justify-center gap-2"
                  >
                    <User className="h-4 w-4" />
                    Add Another Assignee
                  </Button>
                </div>

                <Separator />

                {/* Submit Button */}
                <div className="flex justify-center p-5 text-center">
                  <Button
                    type="submit"
                    className="flex items-center gap-2"
                    variant="outline"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? "Submitting..." : "Submit All Stories"}
                  </Button>
                </div>

                {/* Display messages */}
                <div className="px-5 text-sm text-center space-y-1">
                  {messages.map((msg, index) => (
                    <p
                      key={index}
                      className={
                        msg.startsWith("✅") ? "text-green-600" : "text-red-600"
                      }
                    >
                      {msg}
                    </p>
                  ))}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Separate component for each assignee section
function AssigneeSection({
  assigneeIndex,
  form,
  onRemove,
  canRemove,
}: {
  assigneeIndex: number;
  form: any;
  onRemove: () => void;
  canRemove: boolean;
}) {
  const {
    fields: storyFields,
    append: appendStory,
    remove: removeStory,
  } = useFieldArray({
    control: form.control,
    name: `assignees.${assigneeIndex}.stories`,
  });

  const [labels, setLabels] = useState<string[]>([]);
  const [parentStories, setParentStories] = useState<string[]>([]);
  const [sprints, setSprints] = useState<string[]>([]);
  const [assignees, setAssignees] = useState<string[]>([]);
  const availableEmails = assignees;

  const [loadingDropdowns, setLoadingDropdowns] = useState(true);

  const addNewStory = () => {
    appendStory({
      title: "",
      parentStory: undefined,
      label: undefined,
      sprint: undefined,
    });
  };

  const removeStoryHandler = (storyIndex: number) => {
    if (storyFields.length > 1) {
      removeStory(storyIndex);
    }
  };
  async function fetchDropdownOptions(
    fieldType: "labels" | "parents" | "sprints" | "assignees"
  ) {
    try {
      const response = await fetch(
        `http://localhost:8001/get-jira-dropdown-options?field_type=${fieldType}`,
        {
          method: "GET",
          headers: { Accept: "application/json" },
        }
      );

      const data = await response.json();
      return data.result?.[fieldType] || [];
    } catch (error) {
      console.error(`Failed to fetch ${fieldType}:`, error);
      return [];
    }
  }

  useEffect(() => {
    async function loadDropdowns() {
      setLoadingDropdowns(true);

      const [fetchedLabels, fetchedEpics, fetchedSprints, fetchedAssignees] =
        await Promise.all([
          fetchDropdownOptions("labels"),
          fetchDropdownOptions("parents"),
          fetchDropdownOptions("sprints"),
          fetchDropdownOptions("assignees"),
        ]);

      console.log("Labels:", fetchedLabels);
      console.log("Epics (Parent Stories):", fetchedEpics);
      console.log("Sprints:", fetchedSprints);
      console.log("Assignees:", fetchedAssignees);

      setLabels(fetchedLabels);
      setParentStories(fetchedEpics);
      setSprints(fetchedSprints);
      setAssignees(fetchedAssignees);
      setLoadingDropdowns(false);
    }

    loadDropdowns();
  }, []);

  return (
    <Card
      className="border border-blue-200 p-5 shadow-sm mb-4 "
      style={{ backgroundColor: cyan.cyan3 }}
    >
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <CardTitle className="text-xl font-bold text-blue-600 pt-3 ">
              Assignee {assigneeIndex + 1}
            </CardTitle>
            {/* <Badge variant="outline">
              {storyFields.length} {storyFields.length === 1 ? 'story' : 'stories'}
            </Badge> */}
          </div>
          {canRemove && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRemove}
              className="text-red-600 hover:text-red-700 hover:bg-red-100 rounded-full"
            >
              <Trash className="h-4 w-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Assignee Email - First Field */}
        <FormField
          control={form.control}
          name={`assignees.${assigneeIndex}.email`}
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-base font-semibold text-center p-4">
                Assignee Email{" "}
                <span
                  className="text-red-500"
                  style={{ backgroundColor: cyan.cyan3 }}
                >
                  *
                </span>
              </FormLabel>
              <br />
              <Select onValueChange={field.onChange} value={field.value}>
                <FormControl>
                  <SelectTrigger className="h-11 w-50 z-100">
                    <SelectValue placeholder="Select assignee email" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent
                  className="z-50 shadow-sm"
                  style={{ backgroundColor: cyan.cyan3 }}
                >
                  {availableEmails.map((email) => (
                    <SelectItem key={email} value={email}>
                      {email}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Stories for this assignee */}
        <div className="space-y-6 p-5">
          <h3 className="text-lg font-semibold text-gray-700 ">Stories</h3>

          {storyFields.map((story, storyIndex) => (
            <Card
              key={story.id}
              className="border border-gray-300 p-4 rounded-md shadow-lg mb-3"
              style={{ backgroundColor: cyan.cyan2 }}
            >
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  {/* <CardTitle className="text-base">
                    Story {storyIndex + 1}
                  </CardTitle> */}
                  {storyFields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeStoryHandler(storyIndex)}
                      className="text-red-500 hover:text-red-600 hover:bg-red-100"
                    >
                      <Trash className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-6 overflow-visible">
                {/* Story Title */}
                <FormField
                  control={form.control}
                  name={`assignees.${assigneeIndex}.stories.${storyIndex}.title`}
                  render={({ field }) => (
                    <FormItem className="mb-4">
                      <FormLabel>
                        Story Title <span className="text-red-30">*</span>
                      </FormLabel>
                      <br />
                      <FormControl className="w-100 bg-white">
                        <StoryTitleTextarea
                          name={`assignees.${assigneeIndex}.stories.${storyIndex}.title`}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Parent Story 
                <FormField
                  control={form.control}
                  name={`assignees.${assigneeIndex}.stories.${storyIndex}.parentStory`}
                  render={({ field }) => (
                    <FormItem className="mb-4">
                      <FormLabel>Parent Story (Optional)</FormLabel>
                      <br />
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-100 z-50 bg-white rounded-lg ">
                            <SelectValue placeholder="Select parent story" />
                          </SelectTrigger>
                        </FormControl>

                        <SelectContent
                          className="z-50 bg-white shadow-sm max-h-60 overflow-y-auto scrollbar scrollbar-thumb-gray-400 scrollbar-track-gray-100"
                          position="popper"
                        >
                          <ScrollArea.Root
                            type="always"
                            style={{ maxHeight: "16rem" }}
                          >
                            <ScrollArea.Viewport>
                              <div className="pr-2">
                                {parentStories.map((story) => (
                                  <SelectItem key={story} value={story}>
                                    {story}
                                  </SelectItem>
                                ))}
                              </div>
                            </ScrollArea.Viewport>

                            <ScrollArea.Scrollbar orientation="vertical">
                              <ScrollArea.Thumb />
                            </ScrollArea.Scrollbar>
                          </ScrollArea.Root>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                */}

                {/* Label 
                <FormField
                  control={form.control}
                  name={`assignees.${assigneeIndex}.stories.${storyIndex}.label`}
                  render={({ field }) => (
                    <FormItem className="mb-4">
                      <FormLabel>Label (Optional)</FormLabel>
                      <br />
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-100 bg-white">
                            <SelectValue placeholder="Select label" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="z-50 bg-white shadow-sm">
                          {labels.map((label) => (
                            <SelectItem key={label} value={label}>
                              {label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                  */}

                {/* Sprint */}
                <FormField
                  control={form.control}
                  name={`assignees.${assigneeIndex}.stories.${storyIndex}.sprint`}
                  render={({ field }) => (
                    <FormItem className="mb-4">
                      <FormLabel>Sprint (Optional)</FormLabel>
                      <br />
                      <Select
                        onValueChange={field.onChange}
                        value={field.value || undefined}
                      >
                        <FormControl>
                          <SelectTrigger className="h-11 w-100 bg-white ">
                            <SelectValue placeholder="Select sprint" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent className="z-50 bg-white shadow-sm">
                          {sprints.map((sprint, index) => (
                            <SelectItem key={index} value={sprint}>
                              {sprint}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>
          ))}

          {/* Add More Story Button */}
          {/* <div className="flex justify-center pt-5 text-center">
            <Button
              type="button"
              variant="outline"
              radius="full"
              onClick={addNewStory}
              className="flex items-center justify-center gap-2"
              style={{ backgroundColor: cyan.cyan7 }}
            >
              <Plus className="h-4 w-4" />
              Add More Story
            </Button>
          </div> */}
        </div>
      </CardContent>
    </Card>
  );
}

export default App;
