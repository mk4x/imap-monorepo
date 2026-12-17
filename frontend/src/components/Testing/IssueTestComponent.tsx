import { useState } from "react";
import { issueService } from "../../api/services/issueService";
import type {
  IssueCategory,
  IssueReporterType,
  IssueStatus,
} from "../../api/types/issue";

import {
  _checkIfNumber,
  _optionalString,
  _optionalNumber,
} from "./HelperFunctions";

type Service =
  | "reportIssue"
  | "listIssues"
  | "getIssue"
  | "updateIssue"
  | "addNote"
  | "trackIssue"
  | "uploadPhoto"
  | "getPhoto"
  | "claimIssue";

export default function IssueTestComponent() {
  const [service, setService] = useState<Service>("reportIssue");

  const [values, setValues] = useState({
    token: "",
    id: "",
    photoId: "",
    category: "",
    subject: "",
    description: "",
    reporterType: "",
    reporterEmail: "",
    status: "",
    building: "",
    room: "",
    assignee: "",
    mine: false,
    createdAfter: "",
    limit: "",
    offset: "",
    assigneeId: "",
    note: "",
    file: null as File | null,
  });

  const [result, setResult] = useState("");
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(false);

  const [photo, setPhoto] = useState<string | null>(null);

  // Necessary to keep the values state as one single dict
  function _set(field: string, value: string | boolean | File | null) {
    setValues({
      ...values,
      [field]: value,
    });
  }

  async function runTest() {
    setLoading(true);
    setResult("");
    setError(false);
    setPhoto(null);

    try {
      let response: unknown;
      switch (service) {
        case "reportIssue":
          response = await issueService.reportIssue(values.token, {
            category: values.category as IssueCategory,
            subject: values.subject,
            description: values.description,
            reporter_type: (values.reporterType || undefined) as
              IssueReporterType | undefined,
            reporter_email: values.reporterEmail || undefined,
          });
          break;

        case "listIssues":
          response = await issueService.listIssues({
            status: (values.status || undefined) as IssueStatus[] | undefined,
            building: values.building || undefined,
            room: values.room || undefined,
            category: (values.category || undefined) as
              IssueCategory | undefined,
            assignee: values.assignee || undefined,
            mine: values.mine || undefined,
            reporter_type: (values.reporterType || undefined) as
              IssueReporterType | undefined,
            reporter_email: values.reporterEmail || undefined,
            limit: _checkIfNumber(values.limit),
            offset: _checkIfNumber(values.offset),
          });
          break;

        case "getIssue":
          response = await issueService.getIssue(Number(values.id));
          break;

        case "updateIssue":
          response = await issueService.updateIssue(Number(values.id), {
            category: _optionalString(values.category) as
              IssueCategory | undefined,
            subject: _optionalString(values.subject),
            description: _optionalString(values.description),
            status: _optionalString(values.status) as IssueStatus | undefined,
            assignee_id: _optionalNumber(values.assigneeId),
            reporter_type: _optionalString(values.reporterType) as
              IssueReporterType | undefined,
            reporter_email: _optionalString(values.reporterEmail),
            note: _optionalString(values.note),
          });
          break;

        case "addNote":
          response = await issueService.addNote(Number(values.id), {
            note: values.note,
          });
          break;

        case "trackIssue":
          response = await issueService.trackIssue(values.token);
          break;

        case "uploadPhoto":
          // Necessary so typechecker doesn't throw a fit
          if (!values.file) throw new Error("Please upload a photo");

          response = await issueService.uploadPhoto(values.token, {
            file: values.file,
          });
          break;

        case "getPhoto": {
          const blob = await issueService.getPhoto(
            Number(values.id),
            Number(values.photoId),
          );

          const imageUrl = URL.createObjectURL(blob);

          setPhoto(imageUrl);

          response = "Photo retrieved";
          break;
        }

        case "claimIssue":
          response = await issueService.claimIssue(Number(values.id));
          break;
      }

      setResult(
        response === undefined
          ? "Request went through."
          : JSON.stringify(response, null, 2),
      );
    } catch (err) {
      setResult(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "mt-1 w-full rounded border border-gray-300 px-3 py-2 text-sm";
  const labelClass = "block text-sm font-medium text-gray-700";

  return (
    <div className="mx-auto max-w-xl space-y-4 rounded-lg border bg-white p-5">
      <h2 className="text-xl font-semibold">Issue service tester</h2>

      <label className={labelClass}>
        Service
        <select
          className={inputClass}
          value={service}
          onChange={(e) => {
            setService(e.target.value as Service);
            setResult("");
          }}
        >
          <option value="reportIssue">Report issue (public)</option>
          <option value="trackIssue">Track issue (public)</option>
          <option value="uploadPhoto">Upload photo (public)</option>
          <option value="listIssues">List issues (staff)</option>
          <option value="getIssue">Get issue (staff)</option>
          <option value="updateIssue">Update issue (staff)</option>
          <option value="addNote">Add note (staff)</option>
          <option value="getPhoto">Get photo (staff)</option>
          <option value="claimIssue">Claim issue (staff)</option>
        </select>
      </label>

      {service === "reportIssue" && (
        <>
          <label className={labelClass}>
            Room token
            <input
              className={inputClass}
              value={values.token}
              onChange={(e) => _set("token", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Category
            <input
              className={inputClass}
              value={values.category}
              onChange={(e) => _set("category", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Subject
            <input
              className={inputClass}
              value={values.subject}
              onChange={(e) => _set("subject", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Description
            <textarea
              className={inputClass}
              value={values.description}
              onChange={(e) => _set("description", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Reporter type
            <input
              className={inputClass}
              value={values.reporterType}
              onChange={(e) => _set("reporterType", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Reporter email
            <input
              className={inputClass}
              value={values.reporterEmail}
              onChange={(e) => _set("reporterEmail", e.target.value)}
            />
          </label>
        </>
      )}

      {service === "trackIssue" && (
        <label className={labelClass}>
          Tracking token
          <input
            className={inputClass}
            value={values.token}
            onChange={(e) => _set("token", e.target.value)}
          />
        </label>
      )}

      {service === "uploadPhoto" && (
        <>
          <label className={labelClass}>
            Tracking token
            <input
              className={inputClass}
              value={values.token}
              onChange={(e) => _set("token", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Photo
            <input
              type="file"
              accept="image/*"
              className={inputClass}
              onChange={(e) => _set("file", e.target.files?.[0] ?? null)}
            />
          </label>
        </>
      )}

      {service === "listIssues" && (
        <>
          <label className={labelClass}>
            Status
            <input
              className={inputClass}
              value={values.status}
              onChange={(e) => _set("status", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Building
            <input
              className={inputClass}
              value={values.building}
              onChange={(e) => _set("building", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Room
            <input
              className={inputClass}
              value={values.room}
              onChange={(e) => _set("room", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Category
            <input
              className={inputClass}
              value={values.category}
              onChange={(e) => _set("category", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Assignee
            <input
              className={inputClass}
              value={values.assignee}
              onChange={(e) => _set("assignee", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Mine
            <input
              type="checkbox"
              checked={values.mine}
              onChange={(e) => _set("mine", e.target.checked)}
            />
          </label>
          <label className={labelClass}>
            Reporter type
            <input
              className={inputClass}
              value={values.reporterType}
              onChange={(e) => _set("reporterType", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Reporter email
            <input
              className={inputClass}
              value={values.reporterEmail}
              onChange={(e) => _set("reporterEmail", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Created after
            <input
              type="datetime-local"
              className={inputClass}
              value={values.createdAfter}
              onChange={(e) => _set("createdAfter", e.target.value)}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelClass}>
              Limit
              <input
                type="number"
                className={inputClass}
                value={values.limit}
                onChange={(e) => _set("limit", e.target.value)}
              />
            </label>
            <label className={labelClass}>
              Offset
              <input
                type="number"
                className={inputClass}
                value={values.offset}
                onChange={(e) => _set("offset", e.target.value)}
              />
            </label>
          </div>
        </>
      )}

      {(service === "getIssue" ||
        service === "updateIssue" ||
        service === "addNote" ||
        service === "getPhoto" ||
        service === "claimIssue") && (
        <label className={labelClass}>
          Issue ID
          <input
            type="number"
            className={inputClass}
            value={values.id}
            onChange={(e) => _set("id", e.target.value)}
          />
        </label>
      )}

      {service === "getPhoto" && (
        <label className={labelClass}>
          Photo ID
          <input
            type="number"
            className={inputClass}
            value={values.photoId}
            onChange={(e) => _set("photoId", e.target.value)}
          />
        </label>
      )}

      {service === "updateIssue" && (
        <>
          <label className={labelClass}>
            Category
            <input
              className={inputClass}
              value={values.category}
              onChange={(e) => _set("category", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Subject
            <input
              className={inputClass}
              value={values.subject}
              onChange={(e) => _set("subject", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Description
            <textarea
              className={inputClass}
              value={values.description}
              onChange={(e) => _set("description", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Status
            <input
              className={inputClass}
              value={values.status}
              onChange={(e) => _set("status", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Assignee ID
            <input
              type="number"
              className={inputClass}
              value={values.assigneeId}
              onChange={(e) => _set("assigneeId", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Reporter type
            <input
              className={inputClass}
              value={values.reporterType}
              onChange={(e) => _set("reporterType", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Reporter email
            <input
              className={inputClass}
              value={values.reporterEmail}
              onChange={(e) => _set("reporterEmail", e.target.value)}
            />
          </label>
          <label className={labelClass}>
            Note
            <textarea
              className={inputClass}
              value={values.note}
              onChange={(e) => _set("note", e.target.value)}
            />
          </label>
        </>
      )}

      {service === "addNote" && (
        <label className={labelClass}>
          Note
          <textarea
            className={inputClass}
            value={values.note}
            onChange={(e) => _set("note", e.target.value)}
          />
        </label>
      )}

      <button
        type="button"
        onClick={runTest}
        disabled={loading}
        className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {loading ? "Running..." : "Run service"}
      </button>

      {result && (
        <pre
          className={`max-h-96 overflow-auto whitespace-pre-wrap break-words rounded p-3 text-sm ${
            error ? "bg-red-50 text-red-700" : "bg-gray-100 text-gray-800"
          }`}
        >
          {result}
        </pre>
      )}
      {service === "getPhoto" && photo && (
        <div className="space-y-3 rounded-lg border p-4">
          <h3 className="font-semibold">Issue photo</h3>

          <img
            src={photo}
            alt="Issue photo"
            className="mx-auto max-h-64 object-contain"
          />

          <a
            href={photo}
            download={`issue-${values.id}-photo-${values.photoId}`}
            className={inputClass}
          >
            Download photo
          </a>
        </div>
      )}
    </div>
  );
}
